// Checks links into the docs without touching the network: every docs.vale.sh
// URL in the site and every relative .md link in docs/ must name a page that
// SUMMARY.md publishes, and any #anchor must match a heading on that page.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, relative, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const DOCS_URL = /https?:\/\/docs\.vale\.sh(\/[^\s"'`)<>\]}]*)?/g;
const MD_LINK = /\]\(([^)\s]+)\)/g;
// fields.ts builds docs URLs with a docs('path') helper.
const DOCS_HELPER = /\bdocs\(\s*'([^']*)'\s*\)/g;
const SOURCE_EXT = /\.(svelte|ts|js|mjs|json|md|svx|html)$/;
// Files GitBook serves itself rather than from a page.
const GITBOOK_FILES = new Set(['llms.txt', 'llms-full.txt', 'sitemap.xml']);

// GitBook's heading slug: lowercase, punctuation dropped, spaces to hyphens.
export function slugify(text) {
	return text
		.toLowerCase()
		.replace(/[^\p{L}\p{N}\s-]/gu, '')
		.trim()
		.replace(/\s/g, '-');
}

// Pages SUMMARY.md lists, as paths relative to the docs root.
export function publishedPages(docsDir) {
	const summary = readFileSync(join(docsDir, 'SUMMARY.md'), 'utf8');
	const pages = new Set();
	for (const [, target] of summary.matchAll(MD_LINK)) {
		if (/^[a-z]+:/i.test(target)) continue;
		pages.add(posix.normalize(target.split('#')[0]));
	}
	return pages;
}

// Anchors a page defines: explicit heading links, plain headings, and ids.
export function anchorsOf(text) {
	const anchors = new Set();
	let fenced = false;
	for (const line of text.split('\n')) {
		if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
		if (fenced) continue;
		const heading = line.match(/^#{1,6}\s+(.*)$/);
		if (heading) {
			const linked = heading[1].match(/^\[(.*)\]\([^)#]*#([^)]+)\)\s*$/);
			if (linked) anchors.add(linked[2]);
			anchors.add(slugify(heading[1].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')));
		}
		for (const [, id] of line.matchAll(/\sid="([^"]+)"/g)) anchors.add(id);
	}
	return anchors;
}

function walk(dir, out = []) {
	for (const name of readdirSync(dir)) {
		if (name === 'node_modules' || name.startsWith('.')) continue;
		const path = join(dir, name);
		if (statSync(path).isDirectory()) walk(path, out);
		else if (SOURCE_EXT.test(name)) out.push(path);
	}
	return out;
}

function lineOf(text, index) {
	return text.slice(0, index).split('\n').length;
}

export function checkLinks({ root, docsDir = join(root, 'docs'), sourceDirs = [] }) {
	const pages = publishedPages(docsDir);
	const anchorCache = new Map();
	const problems = [];

	const anchors = (page) => {
		if (!anchorCache.has(page)) {
			anchorCache.set(page, anchorsOf(readFileSync(join(docsDir, page), 'utf8')));
		}
		return anchorCache.get(page);
	};

	// Resolves a page path and anchor, returning a problem or null.
	const verify = (page, anchor) => {
		if (!existsSync(join(docsDir, page))) return `no such page: ${page}`;
		if (!pages.has(page)) return `${page} is not in SUMMARY.md, so GitBook does not publish it`;
		if (anchor && !anchors(page).has(decodeURIComponent(anchor))) {
			return `no heading #${anchor} in ${page}`;
		}
		return null;
	};

	const report = (file, text, index, link, problem) => {
		if (problem) {
			problems.push({ file: relative(root, file), line: lineOf(text, index), link, problem });
		}
	};

	// docs.vale.sh URLs anywhere in the site, docs included.
	for (const file of [...sourceDirs.flatMap((dir) => walk(dir)), ...walk(docsDir)]) {
		const text = readFileSync(file, 'utf8');
		const urls = [
			...text.matchAll(DOCS_URL),
			...[...text.matchAll(DOCS_HELPER)].map((m) =>
				Object.assign([m[0], `/${m[1]}`], { index: m.index })
			)
		];
		for (const match of urls) {
			const url = match[0].replace(/[.,;:]+$/, '');
			if (url.includes('${')) continue;
			const [pathAndQuery, anchor] = (match[1] ?? '/').split('#');
			let path = pathAndQuery.split('?')[0].replace(/^\/+|\/+$/g, '');
			if (GITBOOK_FILES.has(path)) continue;
			path = path.replace(/\.md$/, '');
			const page = !path
				? 'README.md'
				: existsSync(join(docsDir, path, 'README.md'))
					? `${path}/README.md`
					: `${path}.md`;
			report(file, text, match.index, url, verify(page, anchor));
		}
	}

	// Relative links between docs pages.
	for (const file of walk(docsDir)) {
		if (!file.endsWith('.md')) continue;
		const text = readFileSync(file, 'utf8');
		for (const match of text.matchAll(MD_LINK)) {
			const target = match[1];
			if (/^[a-z]+:/i.test(target) || target.startsWith('/')) continue;
			const [path, anchor] = target.split('#');
			if (path && !path.endsWith('.md')) continue;
			const page = path
				? posix.normalize(posix.join(posix.dirname(relative(docsDir, file)), path))
				: relative(docsDir, file);
			report(file, text, match.index, target, verify(page, anchor));
		}
	}

	return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const root = join(dirname(fileURLToPath(import.meta.url)), '..');
	const problems = checkLinks({ root, sourceDirs: [join(root, 'src'), join(root, 'static')] });
	for (const p of problems) console.error(`${p.file}:${p.line}: ${p.link}: ${p.problem}`);
	if (problems.length) {
		console.error(`\n${problems.length} broken link(s)`);
		process.exit(1);
	}
	console.log('All docs links resolve.');
}
