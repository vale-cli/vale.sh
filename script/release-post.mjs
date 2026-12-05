#!/usr/bin/env node
/**
 * Publishes what the site has for a Vale release, and writes the part of the
 * release notes that goes above the changelog.
 *
 *   node script/release-post.mjs v3.29.0           # publish the posts
 *   node script/release-post.mjs --notes v3.29.0   # print the notes
 *   node script/release-post.mjs --body v3.29.0    # rewrite a release body
 *
 * A release carries three kinds of thing:
 *
 *   - Posts. A post opts in with `release: 'v3.29.0'` in its front matter.
 *     Publishing sets `draft: false` and dates the post today.
 *   - Packages and links, listed under the version in
 *     src/lib/data/releases.json. A package named there is looked up in
 *     packages.json; one the library doesn't have yet is written in full.
 *   - Highlights, a list of sentences in the same file.
 *
 * --notes changes nothing. With nothing for the release, both print nothing
 * and exit 0.
 *
 * --body reads the release's current body on stdin, as GoReleaser wrote it,
 * and prints the one to publish: the notes above, and the changelog sorted
 * into features, fixes, and performance, with the rest folded away. Running
 * it on its own output changes nothing.
 */

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

/** The front matter's lines, and where they sit in the file's lines. */
function frontMatter(text) {
	const lines = text.split('\n');
	if (lines[0] !== '---') return null;
	const end = lines.indexOf('---', 1);
	return end === -1 ? null : { lines, end };
}

/** A top-level scalar from the front matter, unquoted. */
export function field(text, key) {
	const fm = frontMatter(text);
	if (!fm) return null;
	const re = new RegExp(`^${key}:\\s*(.*)$`);
	for (const line of fm.lines.slice(1, fm.end)) {
		const m = re.exec(line);
		if (!m) continue;
		const raw = m[1].trim();
		if (raw.startsWith("'") && raw.endsWith("'")) return raw.slice(1, -1).replaceAll("''", "'");
		if (raw.startsWith('"') && raw.endsWith('"')) return raw.slice(1, -1).replaceAll('\\"', '"');
		return raw;
	}
	return null;
}

/** The posts whose `release` is `version`, in file order. */
export function findReleasePosts(dir, version) {
	const found = [];
	for (const file of readdirSync(dir).sort()) {
		if (!file.endsWith('.md')) continue;
		const text = readFileSync(join(dir, file), 'utf8');
		if (field(text, 'release') === version) {
			found.push({ file: join(dir, file), slug: file.replace(/\.md$/, ''), text });
		}
	}
	return found;
}

/** The post with `draft: false` and `date` set to `today`. */
export function publish(text, today) {
	const fm = frontMatter(text);
	if (!fm) throw new Error('the post has no front matter');
	const lines = [...fm.lines];
	const header = lines.slice(0, fm.end);
	const dateAt = header.findIndex((l) => /^date:/.test(l));
	if (dateAt === -1) throw new Error('the post has no date');
	lines[dateAt] = `date: '${today}'`;
	const draftAt = header.findIndex((l) => /^draft:/.test(l));
	if (draftAt === -1) {
		lines.splice(dateAt + 1, 0, 'draft: false');
	} else {
		lines[draftAt] = 'draft: false';
	}
	return lines.join('\n');
}

const escape = (text) =>
	text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** Text for an HTML cell, where Markdown isn't read: a code span keeps its look. */
const cell = (text) => escape(text).replace(/`([^`]+)`/g, '<code>$1</code>');

/** A post as a row: its social card at thumbnail width, beside its title and summary. */
function postRow(post) {
	const title = field(post.text, 'title');
	const description = field(post.text, 'description');
	const image = field(post.text, 'image') ?? `/blog/og/${post.slug}.png`;
	const alt = escape(field(post.text, 'imageAlt') ?? title).replaceAll('"', '&quot;');
	const url = `https://vale.sh/blog/${post.slug}`;
	return [
		'<tr>',
		`<td width="220"><a href="${url}"><img src="https://vale.sh${image}" alt="${alt}" width="220"></a></td>`,
		`<td><a href="${url}"><b>${cell(title)}</b></a>${description ? `<br>${cell(description)}` : ''}</td>`,
		'</tr>'
	].join('\n');
}

/**
 * A package as the release names it: a name the library has, or an object
 * with `name`, `url`, and `summary` for one it doesn't have yet.
 */
export function resolvePackage(entry, library) {
	if (typeof entry !== 'string') {
		for (const key of ['name', 'url', 'summary']) {
			if (!entry?.[key]) throw new Error(`a package written in full needs a ${key}`);
		}
		return { ...entry, listed: false };
	}
	const found = library.find((p) => p.name === entry);
	if (!found) throw new Error(`${entry} is not in packages.json; write it in full`);
	return { name: found.name, url: found.homepage, summary: found.description, listed: true };
}

/**
 * The Markdown that leads the GitHub release, above the changelog. `entry`
 * is the release's object from releases.json, or undefined. A section with
 * nothing in it is left out; with nothing at all, the result is empty.
 */
export function notes(posts, entry = {}, library = []) {
	const parts = [];

	if (entry.highlights?.length) {
		parts.push('## Highlights', entry.highlights.map((h) => `- ${h}`).join('\n'));
	}

	if (posts.length) {
		parts.push('## From the blog', ['<table>', ...posts.map(postRow), '</table>'].join('\n'));
	}

	if (entry.packages?.length) {
		const lines = entry.packages
			.map((p) => resolvePackage(p, library))
			.map((p) => {
				// Only a package the library lists can be added by name.
				const add = p.listed ? ` Add it with \`Packages = ${p.name}\`.` : '';
				return `- **[${p.name}](${p.url})**: ${p.summary}${add}`;
			});
		parts.push('## Packages', lines.join('\n'));
	}

	if (entry.links?.length) {
		const lines = entry.links.map((l) => {
			for (const key of ['label', 'title', 'url']) {
				if (!l[key]) throw new Error(`a link needs a ${key}`);
			}
			return `- **${l.label}:** [${l.title}](${l.url})${l.summary ? `. ${l.summary}` : ''}`;
		});
		parts.push('## More', lines.join('\n'));
	}

	return parts.join('\n\n');
}

const START = '<!-- notes:start -->';
const END = '<!-- notes:end -->';

const GROUPS = [
	['Features', /^feat(\(.+\))?!?:/],
	['Fixes', /^fix(\(.+\))?!?:/],
	['Performance', /^perf(\(.+\))?!?:/]
];

/**
 * The changelog section with its commits sorted by kind. Chores, tests, CI
 * and anything untyped are folded into one closed block. Everything outside
 * the section is returned as it was.
 */
export function changelog(body) {
	// GitHub stores a body with CRLF line endings.
	const lines = body.replaceAll('\r\n', '\n').split('\n');
	const at = lines.findIndex((l) => /^## Changelog\s*$/.test(l));
	if (at === -1) return body;
	let end = lines.findIndex((l, i) => i > at && /^## /.test(l));
	if (end === -1) end = lines.length;

	// Every commit in the section, whether or not it has been sorted before.
	const commits = lines
		.slice(at + 1, end)
		.map((l) => /^[*-] ([0-9a-f]{7,40}) (.+)$/.exec(l))
		.filter(Boolean)
		.map((m) => ({ sha: m[1], subject: m[2] }));
	if (!commits.length) return body;

	const out = ['## Changelog'];
	const rest = [...commits];
	for (const [title, re] of GROUPS) {
		const mine = rest.filter((c) => re.test(c.subject));
		if (!mine.length) continue;
		for (const c of mine) rest.splice(rest.indexOf(c), 1);
		out.push('', `### ${title}`, '', ...mine.map((c) => `* ${c.sha} ${c.subject}`));
	}
	if (rest.length) {
		out.push(
			'',
			'<details>',
			`<summary>Maintenance (${rest.length})</summary>`,
			'',
			...rest.map((c) => `* ${c.sha} ${c.subject}`),
			'',
			'</details>'
		);
	}
	return [...lines.slice(0, at), ...out, ...lines.slice(end)].join('\n');
}

/**
 * A release body with `text` as its notes and its changelog sorted. Notes
 * from an earlier run are replaced, so a workflow that runs twice writes
 * them once.
 */
export function body(current, text) {
	const a = current.indexOf(START);
	const b = current.indexOf(END);
	const bare = (
		a !== -1 && b > a ? current.slice(0, a) + current.slice(b + END.length) : current
	).trim();
	const sorted = changelog(bare);
	return text ? `${START}\n${text}\n${END}\n\n${sorted}\n` : `${sorted}\n`;
}

/** A JSON file under src/lib/data, or `fallback` when it isn't there. */
function data(name, fallback) {
	try {
		return JSON.parse(readFileSync(join(root, 'src/lib/data', name), 'utf8'));
	} catch (err) {
		if (err.code === 'ENOENT') return fallback;
		throw err;
	}
}

function main(args) {
	const mode = args[0]?.startsWith('--') ? args[0] : '';
	const notesOnly = mode === '--notes';
	const version = mode ? args[1] : args[0];
	if (!['', '--notes', '--body'].includes(mode) || !/^v\d+\.\d+\.\d+$/.test(version ?? '')) {
		console.error('usage: node script/release-post.mjs [--notes | --body] vX.Y.Z');
		process.exit(2);
	}

	const posts = findReleasePosts(join(root, 'src/posts'), version);

	if (mode) {
		const out = notes(posts, data('releases.json', {})[version], data('packages.json', []));
		if (notesOnly) {
			if (out) console.log(out);
		} else {
			process.stdout.write(body(readFileSync(0, 'utf8'), out));
		}
		return;
	}
	if (!posts.length) return;

	// The build refuses a published post without its lint report.
	const report = JSON.parse(readFileSync(join(root, 'src/lib/data/lint.json'), 'utf8'));
	for (const post of posts) {
		if (!(post.slug in report.posts)) {
			console.error(
				`src/posts/${post.slug}.md has no entry in src/lib/data/lint.json; run pnpm posts`
			);
			process.exit(1);
		}
	}

	const today = new Date().toISOString().slice(0, 10);
	for (const post of posts) writeFileSync(post.file, publish(post.text, today));
	console.log(posts.map((p) => p.slug).join(', '));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	main(process.argv.slice(2));
}
