import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLinks, slugify } from '../script/check-links.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), 'data', 'links');

test('reports only the broken docs links', () => {
	const problems = checkLinks({ root, sourceDirs: [join(root, 'src')] });
	const found = problems.map((p) => `${p.file}:${p.line} ${p.link}`).sort();
	assert.deepEqual(found, [
		'docs/README.md:3 guides/draft.md',
		'docs/README.md:3 guides/setup.md#nope',
		"src/fields.ts:2 docs('guides/gone')",
		'src/page.svelte:5 https://docs.vale.sh/guides/setup#not-a-heading',
		'src/page.svelte:6 https://docs.vale.sh/guides/draft'
	]);
});

test('explains an unlisted page', () => {
	const problems = checkLinks({ root, sourceDirs: [join(root, 'src')] });
	const draft = problems.find((p) => p.link === 'https://docs.vale.sh/guides/draft');
	assert.match(draft.problem, /not in SUMMARY\.md/);
});

test('slugs headings the way GitBook does', () => {
	assert.equal(slugify('Plain heading, with punctuation!'), 'plain-heading-with-punctuation');
	assert.equal(slugify("What a page's data"), 'what-a-pages-data');
});
