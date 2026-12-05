import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';

import {
	body,
	changelog,
	field,
	findReleasePosts,
	notes,
	publish,
	resolvePackage
} from '../script/release-post.mjs';

const POST = `---
title: 'Vale 3.29: what''s new'
description: "Typst, and a faster \\"sync\\"."
date: '2026-11-20'
draft: true
release: 'v3.29.0'
tags: ['releases']
---

Body text with release: v9.9.9 in it.
`;

describe('field', () => {
	it('unquotes single- and double-quoted scalars', () => {
		assert.equal(field(POST, 'title'), "Vale 3.29: what's new");
		assert.equal(field(POST, 'description'), 'Typst, and a faster "sync".');
		assert.equal(field(POST, 'release'), 'v3.29.0');
	});

	it('reads only the front matter', () => {
		assert.equal(field('no front matter\nrelease: v1.0.0\n', 'release'), null);
		assert.equal(field(POST, 'missing'), null);
	});
});

describe('publish', () => {
	it('clears the draft flag and dates the post', () => {
		const out = publish(POST, '2026-11-26');
		assert.match(out, /^date: '2026-11-26'$/m);
		assert.match(out, /^draft: false$/m);
		assert.doesNotMatch(out, /draft: true/);
		assert.ok(out.endsWith('Body text with release: v9.9.9 in it.\n'));
	});

	it('adds a draft line when the post has none', () => {
		const out = publish(POST.replace('draft: true\n', ''), '2026-11-26');
		assert.match(out, /^date: '2026-11-26'\ndraft: false$/m);
	});
});

describe('findReleasePosts', () => {
	const dir = mkdtempSync(join(tmpdir(), 'release-post-'));
	after(() => rmSync(dir, { recursive: true, force: true }));
	writeFileSync(join(dir, 'vale-3-29.md'), POST);
	writeFileSync(join(dir, 'other.md'), POST.replace("release: 'v3.29.0'\n", ''));

	it('finds the post that names the release', () => {
		assert.deepEqual(
			findReleasePosts(dir, 'v3.29.0').map((p) => p.slug),
			['vale-3-29']
		);
	});

	it('finds nothing when no post names it, even if the body does', () => {
		assert.deepEqual(findReleasePosts(dir, 'v9.9.9'), []);
	});

	it('finds every post for a release, in file order', () => {
		writeFileSync(join(dir, 'also.md'), POST);
		assert.deepEqual(
			findReleasePosts(dir, 'v3.29.0').map((p) => p.slug),
			['also', 'vale-3-29']
		);
	});
});

describe('notes', () => {
	const post = { slug: 'vale-3-29', text: POST };
	const library = [
		{
			name: 'Std',
			homepage: 'https://github.com/vale-cli/Std',
			description: 'The standard library.'
		}
	];

	it('is empty when the release carries nothing', () => {
		assert.equal(notes([]), '');
		assert.equal(notes([], { highlights: [], packages: [], links: [] }), '');
	});

	it('shows a post as a row with its card at thumbnail width', () => {
		assert.equal(
			notes([post]),
			[
				'## From the blog',
				'',
				'<table>',
				'<tr>',
				'<td width="220"><a href="https://vale.sh/blog/vale-3-29"><img src="https://vale.sh/blog/og/vale-3-29.png" alt="Vale 3.29: what\'s new" width="220"></a></td>',
				'<td><a href="https://vale.sh/blog/vale-3-29"><b>Vale 3.29: what\'s new</b></a><br>Typst, and a faster "sync".</td>',
				'</tr>',
				'</table>'
			].join('\n')
		);
	});

	it("uses the post's own image and alt text, and keeps a code span", () => {
		const text = POST.replace(
			'tags:',
			"image: '/blog/brand/v.png'\nimageAlt: 'The \"banner\" <1>.'\ntags:"
		).replace('Typst, and a faster \\"sync\\".', 'Run `vale sync` & go.');
		const out = notes([{ slug: 's', text }]);
		assert.match(
			out,
			/<img src="https:\/\/vale\.sh\/blog\/brand\/v\.png" alt="The &quot;banner&quot; &lt;1&gt;\." width="220">/
		);
		assert.match(out, /<br>Run <code>vale sync<\/code> &amp; go\.<\/td>/);
	});

	it('gives each post for the release a row', () => {
		const out = notes([post, { slug: 'second', text: POST }]);
		assert.equal(out.match(/<tr>/g).length, 2);
		assert.equal(out.match(/<table>/g).length, 1);
	});

	it('orders the sections: highlights, posts, packages, more', () => {
		const out = notes(
			[post],
			{
				highlights: ['**LaTeX.** Vale lints `.tex` files.'],
				packages: ['Std'],
				links: [{ label: 'Docs', title: 'Markup', url: 'https://docs.vale.sh/topics/markup' }]
			},
			library
		);
		assert.deepEqual(out.match(/^## .+$/gm), [
			'## Highlights',
			'## From the blog',
			'## Packages',
			'## More'
		]);
		assert.match(out, /^- \*\*LaTeX\.\*\* Vale lints `\.tex` files\.$/m);
		assert.match(
			out,
			/^- \*\*\[Std\]\(https:\/\/github\.com\/vale-cli\/Std\)\*\*: The standard library\. Add it with `Packages = Std`\.$/m
		);
		assert.match(out, /^- \*\*Docs:\*\* \[Markup\]\(https:\/\/docs\.vale\.sh\/topics\/markup\)$/m);
	});

	it('carries packages and links with no post', () => {
		const out = notes([], { packages: ['Std'] }, library);
		assert.match(out, /^## Packages/);
		assert.doesNotMatch(out, /From the blog/);
	});

	it('refuses a link with no url', () => {
		assert.throws(() => notes([], { links: [{ label: 'Docs', title: 'Markup' }] }), /needs a url/);
	});
});

describe('resolvePackage', () => {
	const library = [
		{ name: 'Std', homepage: 'https://x/Std', description: 'The standard library.' }
	];

	it('looks a name up in the library', () => {
		assert.deepEqual(resolvePackage('Std', library), {
			name: 'Std',
			url: 'https://x/Std',
			summary: 'The standard library.',
			listed: true
		});
	});

	it('takes a package the library does not have, written in full', () => {
		const p = resolvePackage({ name: 'New', url: 'https://x/New', summary: 'A new one.' }, library);
		assert.equal(p.listed, false);
		assert.doesNotMatch(notes([], { packages: [p] }, library), /Add it with/);
	});

	it('refuses a name the library does not have', () => {
		assert.throws(() => resolvePackage('Nope', library), /not in packages\.json; write it in full/);
	});

	it('refuses a package written in full without its summary', () => {
		assert.throws(
			() => resolvePackage({ name: 'New', url: 'https://x' }, library),
			/needs a summary/
		);
	});
});

const BODY = `## Changelog
* 74aa23a8 feat: Add IgnoredPaths
* 68c67051 ci: Link a release's blog post
* 6388481b fix: Read math shorthands
* f2dbb55a chore: Accept a name in the vocabulary
* 40507c48 feat: load rules from \`.yaml\` files (#1232)
* 6142ce3f perf: Derive a prefilter on first use
* 1ea3e6b7 Build wasm
`;

describe('changelog', () => {
	const out = changelog(BODY);

	it('sorts commits into features, fixes, and performance, in their order', () => {
		assert.deepEqual(out.match(/^### .+$/gm), ['### Features', '### Fixes', '### Performance']);
		assert.match(
			out,
			/### Features\n\n\* 74aa23a8 feat: Add IgnoredPaths\n\* 40507c48 feat: load rules from `\.yaml` files \(#1232\)\n/
		);
	});

	it('folds the rest away, untyped commits included', () => {
		assert.match(
			out,
			/<details>\n<summary>Maintenance \(3\)<\/summary>\n\n\* 68c67051 ci: .+\n\* f2dbb55a chore: .+\n\* 1ea3e6b7 Build wasm\n\n<\/details>/
		);
	});

	it('keeps every commit, once', () => {
		assert.equal(out.match(/^\* [0-9a-f]{8} /gm).length, 7);
	});

	it('changes nothing when run on its own output', () => {
		assert.equal(changelog(out), out);
	});

	it('leaves the text around the section alone', () => {
		const wrapped = `Written by hand.\n\n${BODY}\n## Thanks\n\nTo everyone.\n`;
		const got = changelog(wrapped);
		assert.ok(got.startsWith('Written by hand.\n\n## Changelog\n'));
		assert.ok(got.endsWith('\n## Thanks\n\nTo everyone.\n'));
	});

	it('reads a body with CRLF line endings, as GitHub returns it', () => {
		assert.equal(changelog(BODY.replaceAll('\n', '\r\n')), out);
	});

	it('leaves a body with no changelog alone', () => {
		assert.equal(changelog('Nothing here.\n'), 'Nothing here.\n');
	});
});

describe('body', () => {
	it('puts the notes above the sorted changelog', () => {
		const out = body(BODY, '## Packages\n\n- One.');
		assert.ok(
			out.startsWith(
				'<!-- notes:start -->\n## Packages\n\n- One.\n<!-- notes:end -->\n\n## Changelog\n'
			)
		);
		assert.match(out, /### Features/);
	});

	it('writes the notes once when run twice, and takes new ones', () => {
		const once = body(BODY, '## Packages\n\n- One.');
		assert.equal(body(once, '## Packages\n\n- One.'), once);
		const again = body(once, '## Packages\n\n- Two.');
		assert.doesNotMatch(again, /- One\./);
		assert.equal(again.match(/notes:start/g).length, 1);
	});

	it('sorts the changelog when the release carries nothing', () => {
		const out = body(BODY, '');
		assert.ok(out.startsWith('## Changelog\n'));
		assert.doesNotMatch(out, /notes:start/);
	});

	it('keeps what was written by hand outside the notes', () => {
		const once = body(BODY, '## Packages\n\n- One.');
		const edited = once.replace(
			'<!-- notes:end -->',
			'<!-- notes:end -->\n\nA line added in the editor.'
		);
		assert.match(body(edited, '## Packages\n\n- One.'), /A line added in the editor\./);
	});
});
