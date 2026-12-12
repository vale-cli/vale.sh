/**
 * Audits a package for script/packages.mjs: Vale's own `vale audit`, run by a
 * copy of Vale built from VALE_REF, over one fixed sample document.
 *
 * The times are the build machine's. What travels is the ratio: each style's
 * time over the sample against a one-rule style's, measured in the same run.
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, normalize, resolve } from 'node:path';

export const SAMPLE = 'script/data/audit-sample.md';

/** A style of one rule that never fires: what the engine costs on its own. */
const BASELINE = {
	'Base/Base/One.yml': 'extends: existence\nmessage: "%s"\nlevel: suggestion\ntokens:\n  - zzyzx\n'
};

/** Builds Vale at `ref` once and keeps it; returns the binary's path. */
export function valeAt(ref) {
	const bin = resolve(`node_modules/.cache/vale/${ref}/vale`);
	if (existsSync(bin)) return bin;
	const dir = mkdtempSync(join(tmpdir(), 'vale-src-'));
	const run = (cmd, args) =>
		execFileSync(cmd, args, {
			cwd: dir,
			stdio: ['ignore', 'pipe', 'pipe'],
			env: { ...process.env, GOTOOLCHAIN: 'auto', CGO_ENABLED: '0' }
		});
	try {
		run('git', ['init', '-q']);
		run('git', ['fetch', '-q', '--depth', '1', 'https://github.com/vale-cli/vale', ref]);
		run('git', ['checkout', '-q', 'FETCH_HEAD']);
		mkdirSync(dirname(bin), { recursive: true });
		run('go', ['build', '-trimpath', '-o', bin, './cmd/vale']);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
	return bin;
}

/** Runs `vale audit` over files, a map of archive path to text. */
export function auditFiles(vale, files, sample = '') {
	const dir = mkdtempSync(join(tmpdir(), 'vale-audit-'));
	try {
		for (const [path, text] of Object.entries(files)) {
			// An archive names its own paths; none may leave the directory.
			const to = normalize(join(dir, path));
			if (!to.startsWith(dir + '/') || path.endsWith('/')) continue;
			mkdirSync(dirname(to), { recursive: true });
			writeFileSync(to, text);
		}
		const out = execFileSync(
			vale,
			['audit', '--output=JSON', ...(sample ? ['--sample', resolve(sample)] : []), dir],
			{ stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }
		);
		return JSON.parse(out.toString());
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

/** The one-rule style over the sample. */
export const baseline = (vale) => auditFiles(vale, BASELINE, SAMPLE).measured;

/** The words and bytes of the sample, for the page that cites it. */
export function sampleSize(sample = SAMPLE) {
	const text = readFileSync(sample, 'utf8');
	return { words: text.split(/\s+/).filter(Boolean).length, bytes: Buffer.byteLength(text) };
}

const round = (n) => Math.round(n * 10) / 10;

/** The packages a package's own .vale.ini asks for, by name or URL. */
export function dependencies(files) {
	const out = [];
	for (const [path, bytes] of Object.entries(files)) {
		if (!/(^|\/)\.vale\.ini$/.test(path)) continue;
		const text = typeof bytes === 'string' ? bytes : Buffer.from(bytes).toString('utf8');
		for (const line of text.split('\n')) {
			const m = /^\s*Packages\s*=\s*(.+)$/.exec(line);
			if (m)
				out.push(
					...m[1]
						.split(',')
						.map((s) => s.trim())
						.filter(Boolean)
				);
		}
	}
	return out;
}

/**
 * What a package page shows of an audit. The score is the report's: the
 * share of rules with no correctness finding.
 */
export function summarize(result) {
	const of = (kind) => result.findings.filter((f) => f.kind === kind);
	const named = (findings) =>
		new Set(findings.flatMap((f) => (f.rule ? [f.rule] : (f.rules ?? [])))).size;
	const total = result.rulesAudited;
	// A spelling note says nothing about what a rule matches. See unscored in
	// src/lib/tools/audit.ts.
	const defects = named(of('correctness').filter((f) => f.check !== 'misspelled-text'));
	return {
		rules: total,
		score: total ? Math.round((100 * Math.max(0, total - defects)) / total) : 100,
		defects,
		upgrades: of('upgrade').length
	};
}

/**
 * What a style costs over the sample. `borrowed` is the same measurement of
 * the packages it was installed beside, whose rules are not its own.
 *
 * The time is the one-rule style's plus each of the package's rules', so a
 * dependency's rules are left out and the engine's share is counted once.
 */
export function cost(measured, base, borrowed = []) {
	const theirs = new Set(borrowed.flatMap((m) => m.rules.map((r) => r.rule)));
	const own = measured.rules.filter((r) => !theirs.has(r.rule));
	const lintMs = base.lintMs + own.reduce((n, r) => n + r.lintMs, 0);
	const floor = borrowed.reduce((n, m) => n - m.compileFloorMs, measured.compileFloorMs);
	return {
		compileMs: round(Math.max(0, floor)),
		lintMs: round(lintMs),
		// How many times the one-rule style's time this style takes.
		times: round(lintMs / base.lintMs)
	};
}
