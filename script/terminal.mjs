/**
 * The sessions the home page's terminal shows, recorded by running Vale over
 * the files in script/terminal: a file in each format, from Markdown to a
 * commit message and a Rust source file, a .vale.ini, the Demo and Git
 * styles, a View, and three output templates.
 *
 *   node script/terminal.mjs
 *
 * Each document in formats.json is run through each output in outputs.json
 * with the `vale` on PATH, or the one in $VALE, and the output kept as Vale
 * printed it. Vale's JSON gives the alerts themselves, so the page can tie
 * each one to the text. The result is src/lib/data/terminal.json.
 *
 * The Rust file needs the Rust grammar, which `vale sync` installs under
 * script/terminal/styles/config/grammars: `make terminal` runs both.
 */

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, readdir, writeFile } from 'node:fs/promises';

import { skipped } from './terminal/skips.mjs';
import { real } from './terminal/real.mjs';

const SRC = 'script/terminal';
const OUT = 'src/lib/data/terminal.json';
const VALE = process.env.VALE ?? 'vale';
const GRAMMAR = `${SRC}/styles/config/grammars/rust.wasm`;

if (!existsSync(GRAMMAR))
	throw new Error(`${GRAMMAR} is missing: run \`vale sync\` in ${SRC}, or \`make terminal\`.`);

const read = (path) => readFile(`${SRC}/${path}`, 'utf8');
const folder = async (dir, ext) => {
	const out = {};
	for (const name of (await readdir(`${SRC}/${dir}`)).filter((n) => n.endsWith(ext)).sort()) {
		out[name] = await read(`${dir}/${name}`);
	}
	return out;
};

const notes = JSON.parse(await read('notes.json'));
// Each demo rule links to the packaged rules it stands in for.
const packages = JSON.parse(await readFile('src/lib/data/packages.json', 'utf8'));
for (const note of Object.values(notes)) note.real = real(note.real, packages);
const formats = JSON.parse(await read('formats.json'));
const outputs = JSON.parse(await read('outputs.json'));
const rules = {};
// config/ holds the View and the grammar, and Scopes is the probe below: neither
// is a style the demo reports with.
const STYLES = (await readdir(`${SRC}/styles`)).filter((d) => !['config', 'Scopes'].includes(d));
for (const style of STYLES.sort()) {
	for (const [name, text] of Object.entries(await folder(`styles/${style}`, '.yml'))) {
		rules[`${style}.${name.replace(/\.yml$/, '')}`] = text;
	}
}

/** Runs Vale as a reader would, from the folder the files are in. */
function vale(args) {
	const res = spawnSync(VALE, ['--no-global', ...args], {
		cwd: SRC,
		encoding: 'utf8',
		env: { ...process.env, NO_COLOR: '1' }
	});
	if (res.error)
		throw new Error(`${VALE} could not run: ${res.error.message}. Set VALE to its path.`);
	if (res.status > 1) throw new Error(`vale ${args.join(' ')} failed:\n${res.stderr}`);
	return { stdout: res.stdout, exit: res.status };
}

// Innermost last: a comment holds a heading, and a paragraph holds code.
const SCOPES = ['comment', 'subject', 'body', 'trailer', 'heading', 'paragraph', 'code'];

/**
 * The scopes Vale reads each word of `path` in, from scopes.ini: the same
 * reading as .vale.ini, with a rule per scope that matches every word. A
 * word in no scope is one Vale skips, such as code.
 */
function scopes(path) {
	const alerts =
		JSON.parse(vale(['--config=scopes.ini', '--output=JSON', path]).stdout)[path] ?? [];
	const words = new Map();
	for (const a of alerts) {
		const key = `${a.Line}:${a.Span[0]}`;
		if (!words.has(key)) words.set(key, { line: a.Line, span: a.Span, scopes: [] });
		words.get(key).scopes.push(a.Message);
	}
	return [...words.values()]
		.map((w) => ({ ...w, scopes: SCOPES.filter((s) => w.scopes.includes(s)) }))
		.sort((a, b) => a.line - b.line || a.span[0] - b.span[0]);
}

const sessions = [];
for (const format of formats) {
	const doc = await read(format.path);
	const runs = outputs.map((output) => {
		const args = [...output.args, format.path];
		return { ...output, args, ...vale(args) };
	});
	const alerts = JSON.parse(vale(['--output=JSON', format.path]).stdout)[format.path] ?? [];
	for (const alert of alerts) {
		if (!notes[alert.Check]) throw new Error(`${alert.Check} has no note in ${SRC}/notes.json`);
	}
	sessions.push({
		...format,
		doc,
		alerts,
		skips: skipped(doc, alerts, notes),
		scopes: scopes(format.path),
		runs
	});
}
for (const check of Object.keys(rules)) {
	if (!sessions.some((s) => s.alerts.some((a) => a.Check === check)))
		throw new Error(`${check} reported nothing`);
}
for (const scope of SCOPES) {
	if (!sessions.some((s) => s.scopes.some((w) => w.scopes.includes(scope))))
		throw new Error(`no word is in the ${scope} scope`);
}

// The page shows each alert with the rule that made it. The config and templates
// stay here.
const data = { notes, rules, formats: sessions };

// Formatted as Prettier formats it, so `pnpm run lint` leaves the file alone.
const prettier = await import('prettier');
await writeFile(
	OUT,
	await prettier.format(JSON.stringify(data), {
		...(await prettier.resolveConfig(OUT)),
		filepath: OUT
	})
);
for (const s of sessions) {
	console.log(`${s.path}: ${s.alerts.length} alerts, ${s.skips.length} near misses`);
}
