// Reports the docs' cross-linking against a table of concepts. A concept is
// something a page defines, such as a key, a check, or a section of a topic,
// and every other page that mentions it should link to it once. The report
// lists the mentions with no link, and the published pages nothing links to.
//
// The table is script/data/docs-concepts.json. Each concept has a `home` (a
// page, or a page and an anchor), the `terms` that mention it, and the pages
// that may mention it without a link (`except`). A term is one of:
//
//   { "code": "StylesPath" }        an inline code span that is exactly this
//   { "codeMatch": "\\bif \\." }    an inline code span this regex matches
//   { "text": "front matter" }      this phrase in prose, any case
//
// The report never fails: whether a mention should link is a judgment call.
// Only a broken table (a home that doesn't exist, a term of no known kind)
// exits 1.
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publishedPages, anchorsOf } from './check-links.mjs';

const MD_LINK = /\[([^\]]*)\]\(([^)\s]+)\)/g;
const HTML_LINK = /<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;

// The pages a page links to, as page paths and page#anchor paths.
export function linksOf(page, text) {
	const targets = new Set();
	const add = (target) => {
		if (/^[a-z]+:/i.test(target) || target.startsWith('/')) return;
		const [path, anchor] = target.split('#');
		if (path && !path.endsWith('.md')) return;
		const resolved = path ? posix.normalize(posix.join(posix.dirname(page), path)) : page;
		targets.add(resolved);
		if (anchor) targets.add(`${resolved}#${anchor}`);
	};
	for (const [, , target] of text.matchAll(MD_LINK)) add(target);
	for (const [, target] of text.matchAll(HTML_LINK)) add(target);
	return targets;
}

// The lines a reader sees as prose: fenced code is blanked, and so are
// headings and the text of links, which already point somewhere. Line
// numbers are kept.
export function proseLines(text) {
	let fenced = false;
	return text.split('\n').map((line) => {
		if (/^\s*(```|~~~)/.test(line)) {
			fenced = !fenced;
			return '';
		}
		if (fenced || /^#{1,6}\s/.test(line)) return '';
		return line.replace(MD_LINK, ' ').replace(HTML_LINK, ' ');
	});
}

function codeSpans(line) {
	return [
		...[...line.matchAll(/`([^`]+)`/g)].map((m) => m[1]),
		...[...line.matchAll(/<code>([\s\S]*?)<\/code>/g)].map((m) => m[1])
	];
}

function escape(s) {
	return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// A function that says whether a line of prose mentions the term.
export function matcher(term) {
	if ('code' in term) return (line) => codeSpans(line).includes(term.code);
	if ('codeMatch' in term) {
		const re = new RegExp(term.codeMatch);
		return (line) => codeSpans(line).some((span) => re.test(span));
	}
	if ('text' in term) {
		const re = new RegExp(`(^|[^\\w-])${escape(term.text)}([^\\w-]|$)`, 'i');
		return (line) => re.test(line.replace(/`[^`]*`|<code>[\s\S]*?<\/code>/g, ' '));
	}
	return null;
}

// Problems with the table itself: a home that doesn't exist, or a term of no
// known kind.
export function checkConcepts(concepts, docsDir) {
	const problems = [];
	const ids = new Set();
	for (const c of concepts) {
		if (ids.has(c.id)) problems.push(`${c.id}: listed twice`);
		ids.add(c.id);
		const [page, anchor] = c.home.split('#');
		if (!existsSync(join(docsDir, page))) {
			problems.push(`${c.id}: no such page ${page}`);
		} else if (anchor && !anchorsOf(readFileSync(join(docsDir, page), 'utf8')).has(anchor)) {
			problems.push(`${c.id}: no heading #${anchor} in ${page}`);
		}
		if (!c.terms?.length) problems.push(`${c.id}: no terms`);
		for (const term of c.terms ?? []) {
			if (!matcher(term)) problems.push(`${c.id}: unknown term ${JSON.stringify(term)}`);
		}
		for (const p of c.except ?? []) {
			if (!existsSync(join(docsDir, p))) problems.push(`${c.id}: except names no page ${p}`);
		}
	}
	return problems;
}

export function docsGraph({ docsDir, concepts }) {
	const pages = [...publishedPages(docsDir)].filter((p) => existsSync(join(docsDir, p)));
	const texts = new Map(pages.map((p) => [p, readFileSync(join(docsDir, p), 'utf8')]));
	const matchers = concepts.map((c) => ({ ...c, tests: c.terms.map(matcher) }));

	const inbound = new Map(pages.map((p) => [p, 0]));
	const unlinked = [];

	for (const page of pages) {
		const text = texts.get(page);
		const links = linksOf(page, text);
		for (const target of links) {
			if (!target.includes('#') && target !== page && inbound.has(target)) {
				inbound.set(target, inbound.get(target) + 1);
			}
		}

		const lines = proseLines(text);
		for (const c of matchers) {
			const homePage = c.home.split('#')[0];
			if (homePage === page || c.except?.includes(page) || links.has(c.home)) continue;
			const index = lines.findIndex((line) => c.tests.some((test) => test(line)));
			if (index >= 0) unlinked.push({ page, line: index + 1, concept: c.id, home: c.home });
		}
	}

	const orphans = pages.filter((p) => p !== 'README.md' && inbound.get(p) === 0);
	const edges = pages.reduce(
		(n, p) => n + [...linksOf(p, texts.get(p))].filter((t) => !t.includes('#') && t !== p).length,
		0
	);
	return { pages: pages.length, edges, orphans, unlinked };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const root = join(dirname(fileURLToPath(import.meta.url)), '..');
	const docsDir = join(root, 'docs');
	const { concepts } = JSON.parse(
		readFileSync(join(root, 'script', 'data', 'docs-concepts.json'), 'utf8')
	);

	const broken = checkConcepts(concepts, docsDir);
	if (broken.length) {
		for (const p of broken) console.error(`docs-concepts.json: ${p}`);
		process.exit(1);
	}

	const only = process.argv[2];
	const graph = docsGraph({ docsDir, concepts });
	const unlinked = only ? graph.unlinked.filter((u) => u.concept === only) : graph.unlinked;

	for (const u of unlinked) console.log(`docs/${u.page}:${u.line}: ${u.concept} → ${u.home}`);
	if (!only) for (const p of graph.orphans) console.log(`docs/${p}: nothing links here`);
	console.log(
		`\n${graph.pages} pages, ${graph.edges} links between them, ${concepts.length} concepts: ` +
			`${unlinked.length} unlinked mention(s), ${graph.orphans.length} orphan page(s).`
	);
}
