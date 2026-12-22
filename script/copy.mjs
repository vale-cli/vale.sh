#!/usr/bin/env node
/**
 * Lints the copy in one source file of the site, the way `pnpm run lint:copy`
 * lints the built pages.
 *
 *   node script/copy.mjs src/routes/cms/+page.svelte
 *   node script/copy.mjs --hook < payload.json      (a Claude Code hook)
 *
 * Vale reads a .svelte file as HTML, which leaves out the properties of a
 * component, and a .ts file as code, which leaves out its strings. Most of the
 * site's copy is in one or the other, so this takes the copy out of the
 * source itself: the text of each element, each attribute that reads as
 * prose, and each string in a script that reads as prose. Each piece becomes
 * a paragraph of an HTML file under build/.copy/, which the [build/*.html]
 * section of .vale.ini lints with the same rules as the built site. Vale's
 * alerts are then mapped back to the line each piece came from.
 *
 * As a hook, it runs after each edit and hands the alerts back to Claude in
 * the same turn, as the agent-tools plugin's hook does for Markdown. It says
 * nothing about a file it doesn't lint, or a file with nothing to report.
 *
 * A passage that's meant to read the way it does (a quote, or an example of
 * model-written prose) goes between `vale off` and `vale on` comments:
 * `<!-- vale off -->` in markup, `// vale off` in a script.
 */

import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { parse } from 'svelte/compiler';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * The files whose copy is the site's own. Quotes from other people, sample
 * drafts, and the code under src/lib/tools aren't.
 */
export function isCopy(rel) {
	if (!/\.(svelte|ts)$/.test(rel) || /\.d\.ts$/.test(rel)) return false;
	if (!/^src\/(routes|lib\/components|lib\/data|lib\/learn)\/|^src\/lib\/features\.ts$/.test(rel)) {
		return false;
	}
	if (/^src\/lib\/components\/blog\//.test(rel)) return false; // part of the blog's posts
	return !/^src\/lib\/data\/(x-posts|voices|experiments)\.ts$/.test(rel);
}

// Attributes and keys whose values are never copy.
const SKIP = new Set(
	`class className style href src srcset id for type name rel target d viewBox fill stroke role
	xmlns width height loading method action value tabindex lang slot key icon url path slug color
	pattern regex token cmd command commands code out output source`.split(/\s+/)
);

// A value assigned to one of these names, at any depth, is sample text: the
// draft a tool starts with, or an example of the writing a rule reports.
const SAMPLES = /^(sample|samples|example|examples|draft|ai_draft)$/i;

const WORD = /^[^\p{L}\p{N}]*(\p{L}+(['’]\p{L}+)?|\d[\d,.%]*)[^\p{L}\p{N}]*$/u;

/** Whether a string reads as a phrase of prose, as opposed to classes, a path, or code. */
export function isProse(s) {
	const text = s.trim();
	if (/[{}<>=]|https?:|=>|\$\(/.test(text)) return false;
	const words = text.split(/\s+/);
	if (words.length < 3) return false;
	const plain = words.filter((w) => WORD.test(w)).length;
	return plain / words.length >= 0.75 && /\p{Ll}{2}/u.test(text);
}

const BLOCK = new Set(
	'p h1 h2 h3 h4 h5 h6 li dt dd td th figcaption blockquote label button summary legend caption option title'.split(
		' '
	)
);
const INLINE = new Set(
	'a strong em b i span code kbd abbr small sup sub mark s u time q cite br'.split(' ')
);
const RAW = new Set(['code', 'kbd', 'pre', 'script', 'style', 'svg']);

// A short phrase in quotation marks is mentioned, not used ("delve into" in
// a sentence about the words models overuse), so it stands in as Q.
const mentions = (s) => s.replace(/[“"‘]([^“”"‘’]{1,30})[”"’]/g, '“Q”');

const escape = (s) =>
	mentions(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The line of each offset in `text`. */
function lines(text) {
	const starts = [0];
	for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) starts.push(i + 1);
	return (offset) => {
		let lo = 0;
		let hi = starts.length - 1;
		while (lo < hi) {
			const mid = (lo + hi + 1) >> 1;
			if (starts[mid] <= offset) lo = mid;
			else hi = mid - 1;
		}
		return lo + 1;
	};
}

/** The ranges of `text` between `vale off` and `vale on` comments. */
function silenced(text) {
	const ranges = [];
	const re = /(?:<!--|\/\/|\/\*)\s*vale (off|on)\b/g;
	let from = -1;
	for (let m; (m = re.exec(text)); ) {
		if (m[1] === 'off' && from < 0) from = m.index;
		if (m[1] === 'on' && from >= 0) {
			ranges.push([from, m.index]);
			from = -1;
		}
	}
	if (from >= 0) ranges.push([from, text.length]);
	return (offset) => ranges.some(([a, b]) => offset >= a && offset < b);
}

/** The prose strings in a slice of TypeScript, at their offsets in the file. */
function strings(source, offset = 0) {
	const out = [];
	const file = ts.createSourceFile('x.ts', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
	const skipped = (node) => {
		const parent = node.parent;
		if (!parent) return false;
		if (
			ts.isImportDeclaration(parent) ||
			ts.isExportDeclaration(parent) ||
			ts.isLiteralTypeNode(parent) ||
			ts.isExternalModuleReference(parent)
		) {
			return true;
		}
		const nameOf = (n) => n.name?.getText(file).replace(/['"]/g, '');
		const named =
			(ts.isPropertyAssignment(parent) || ts.isVariableDeclaration(parent)) &&
			parent.initializer === node &&
			SKIP.has(nameOf(parent));
		if (named) return true;
		for (let n = parent; n; n = n.parent) {
			if (
				(ts.isPropertyAssignment(n) || ts.isVariableDeclaration(n)) &&
				SAMPLES.test(nameOf(n) ?? '')
			) {
				return true;
			}
		}
		return false;
	};
	const visit = (node) => {
		let text = null;
		if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) text = node.text;
		else if (ts.isTemplateExpression(node)) {
			text = node.head.text + node.templateSpans.map((s) => 'N' + s.literal.text).join('');
		}
		if (text !== null) {
			if (!skipped(node) && isProse(text)) {
				out.push({ at: offset + node.getStart(file) + 1, html: escape(text.replace(/\s+/g, ' ')) });
			}
			if (!ts.isTemplateExpression(node)) return;
		}
		ts.forEachChild(node, visit);
	};
	visit(file);
	return out;
}

/** The pieces of copy in a .svelte file. */
function svelte(source) {
	const ast = parse(source, { modern: true });
	const out = [];

	for (const script of [ast.module, ast.instance]) {
		if (!script) continue;
		const { start, end } = script.content;
		out.push(...strings(source.slice(start, end), start));
	}

	// An expression's value, when the source spells it out.
	const valueOf = (expression) =>
		expression?.type === 'Literal' && typeof expression.value === 'string' ? expression.value : 'N';

	const attributes = (node) => {
		for (const attr of node.attributes ?? []) {
			if (
				attr.type !== 'Attribute' ||
				SKIP.has(attr.name) ||
				/^(data-|on|aria-hidden)/.test(attr.name)
			) {
				continue;
			}
			if (Array.isArray(attr.value)) {
				const text = attr.value
					.map((v) => (v.type === 'Text' ? v.data : valueOf(v.expression)))
					.join('');
				if (isProse(text) && attr.value.length) {
					out.push({ at: attr.value[0].start, html: escape(text.replace(/\s+/g, ' ')) });
				}
			} else if (attr.value && attr.value.type === 'ExpressionTag') {
				const { start, end } = attr.value.expression;
				out.push(...strings(source.slice(start, end), start));
			}
		}
	};

	// The HTML of an inline run, with code kept as code so Vale skips it.
	const inline = (node) => {
		if (node.type === 'Text') return escape(node.data);
		if (node.type === 'ExpressionTag') return escape(valueOf(node.expression));
		if (node.type === 'RegularElement') {
			attributes(node);
			if (node.name === 'br') return ' ';
			const inner = node.fragment.nodes.map(inline).join('');
			return RAW.has(node.name) ? `<code>${inner}</code>` : inner;
		}
		return '';
	};

	const push = (run) => {
		const html = run.map(inline).join('').replace(/\s+/g, ' ').trim();
		const first = run.find((n) => n.type !== 'Text' || n.data.trim());
		const text = html.replace(/<[^>]+>/g, '');
		// Three words besides the values of expressions, which stand in as N.
		const words = text.split(/\s+/).filter((w) => w && w !== 'N');
		if (first && words.length >= 3 && /\p{Ll}{2}/u.test(text)) {
			const at = first.type === 'Text' ? first.start + first.data.search(/\S/) : first.start;
			out.push({ at, html });
		}
	};

	const isInline = (n) =>
		n.type === 'Text' ||
		n.type === 'ExpressionTag' ||
		(n.type === 'RegularElement' && INLINE.has(n.name));

	const fragment = (nodes) => {
		let run = [];
		for (const node of nodes) {
			if (isInline(node)) {
				run.push(node);
				continue;
			}
			if (run.length) push(run);
			run = [];
			visit(node);
		}
		if (run.length) push(run);
	};

	const visit = (node) => {
		if (!node || typeof node !== 'object') return;
		if (node.type === 'RegularElement' || node.type === 'Component' || /^Svelte/.test(node.type)) {
			attributes(node);
			if (RAW.has(node.name)) return;
			if (node.type === 'RegularElement' && BLOCK.has(node.name)) push(node.fragment.nodes);
			else fragment(node.fragment?.nodes ?? []);
			return;
		}
		for (const key of [
			'consequent',
			'alternate',
			'body',
			'fallback',
			'pending',
			'then',
			'catch',
			'fragment'
		]) {
			if (node[key]?.nodes) fragment(node[key].nodes);
		}
	};

	fragment(ast.fragment.nodes);
	return out;
}

/** Each piece of copy in a source file, with the line it starts on. */
export function extract(rel, source) {
	const pieces = rel.endsWith('.svelte') ? svelte(source) : strings(source);
	const line = lines(source);
	const off = silenced(source);
	return pieces
		.filter((p) => !off(p.at))
		.map((p) => ({ line: line(p.at), html: p.html }))
		.sort((a, b) => a.line - b.line);
}

/**
 * Where the pieces are written for Vale. A page keeps its route, so a section
 * for one page (such as [build/*sponsor/why.html]) applies to its source too.
 */
function target(rel, dir) {
	const route = rel.match(/^src\/routes\/(.*?)\/?\+page\.svelte$/);
	const name = route ? route[1] || 'index' : rel.replace(/[/+]/g, '_');
	return join(dir, `${name}.html`);
}

/** Vale's alerts on the copy in `rel`, at the lines they belong to. */
export function lint(rel, source = readFileSync(join(ROOT, rel), 'utf8')) {
	const pieces = extract(rel, source);
	if (!pieces.length) return [];

	const dir = join(ROOT, 'build', '.copy', String(process.pid));
	const file = target(rel, dir);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, pieces.map((p) => `<p>${p.html}</p>`).join('\n') + '\n');
	try {
		const out = execFileSync(
			'vale',
			['--no-global', '--output=JSON', '--no-exit', relative(ROOT, file)],
			{
				cwd: ROOT,
				encoding: 'utf8',
				stdio: ['ignore', 'pipe', 'pipe']
			}
		);
		return Object.values(JSON.parse(out || '{}'))
			.flat()
			.map((a) => ({ ...a, Line: pieces[a.Line - 1]?.line ?? a.Line }));
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

const LEVELS = { suggestion: 0, warning: 1, error: 2 };

/** The hook's report, or null when there's nothing to say. */
export function report(alerts, level = 'error') {
	const kept = alerts.filter((a) => LEVELS[a.Severity] >= (LEVELS[level] ?? 2));
	if (!kept.length) return null;
	const list = kept
		.map((a) => `  line ${a.Line}: ${a.Check} [${a.Severity}] — ${a.Message}`)
		.join('\n');
	// Each alert is a place where the copy doesn't sound like the site's own
	// writing. A few are meant to read that way, and the copy says which.
	return (
		`Vale reports ${kept.length} alert(s) at ${level} level or above in this file's copy:\n${list}\n\n` +
		"Rewrite each one in the site's voice before moving on, keeping the markup and the facts. " +
		'Leave one only where the copy is meant to read that way (a label colon, or a question ' +
		'in the reader’s voice). Do not disable a rule to clear one.'
	);
}

function main() {
	const hook = process.argv.includes('--hook');
	let rel;
	if (hook) {
		let payload;
		try {
			payload = JSON.parse(readFileSync(0, 'utf8'));
		} catch {
			return;
		}
		const path = payload?.tool_input?.file_path;
		if (!path) return;
		rel = relative(ROOT, resolve(path));
	} else {
		rel = process.argv[2];
	}
	if (!rel || !isCopy(rel)) return;

	let alerts;
	try {
		alerts = lint(rel);
	} catch (err) {
		// No Vale, or a file that doesn't parse mid-edit: the hook stays quiet.
		if (!hook) throw err;
		return;
	}

	if (hook) {
		const text = report(alerts, process.env.VALE_HOOK_LEVEL || 'warning');
		if (text) {
			console.log(
				JSON.stringify({
					hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: text }
				})
			);
		}
		return;
	}
	for (const a of alerts) console.log(`${rel}:${a.Line}:${a.Check}:${a.Severity}:${a.Message}`);
	if (fails(alerts)) process.exitCode = 1;
}

/**
 * Whether a run fails. Site's rules are warnings, and each one is copy that
 * isn't in the voice, so a warning fails it. A suggestion is listed but doesn't.
 */
export function fails(alerts) {
	return alerts.some((a) => a.Severity !== 'suggestion');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
