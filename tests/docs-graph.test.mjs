import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { docsGraph, checkConcepts, linksOf, matcher, proseLines } from '../script/docs-graph.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, 'data', 'docs-graph');
const docsDir = join(root, 'docs');
const { concepts } = JSON.parse(readFileSync(join(root, 'concepts.json'), 'utf8'));

test('reports the first unlinked mention of each concept on a page', () => {
	const { unlinked } = docsGraph({ docsDir, concepts });
	assert.deepEqual(unlinked.map((u) => `${u.page}:${u.line} ${u.concept}`).sort(), [
		'guides/unlinked.md:11 StylesPath',
		'guides/unlinked.md:11 conditional sections'
	]);
});

test('a link to the page does not count for a concept that lives at an anchor', () => {
	const links = linksOf('guides/unlinked.md', '[the page](../topics/.vale.ini.md)');
	assert.ok(links.has('topics/.vale.ini.md'));
	assert.ok(!links.has('topics/.vale.ini.md#conditional-sections'));
});

test('reads Markdown and HTML links relative to the page', () => {
	const links = linksOf(
		'guides/a.md',
		'[x](../keys/b.md#top) <a href="../keys/c.md">y</a> [z](https://example.com) [w](#here)'
	);
	assert.deepEqual([...links].sort(), [
		'guides/a.md',
		'guides/a.md#here',
		'keys/b.md',
		'keys/b.md#top',
		'keys/c.md'
	]);
});

test('lists published pages that nothing links to', () => {
	const { orphans } = docsGraph({ docsDir, concepts });
	assert.deepEqual(orphans, ['guides/lonely.md']);
});

test('fenced code, headings, and link text are not prose', () => {
	const lines = proseLines('# `A`\n\n```\n`A`\n```\n[`A`](a.md) and `B`');
	assert.deepEqual(lines, ['', '', '', '', '', '  and `B`']);
});

test('terms match code spans exactly, by pattern, or as a phrase', () => {
	assert.ok(matcher({ code: 'Lang' })('Set `Lang` here.'));
	assert.ok(!matcher({ code: 'Lang' })('Set `Lang = en` here.'));
	assert.ok(matcher({ code: 'Lang' })('<code>Lang</code>'));
	assert.ok(matcher({ codeMatch: '^vale\\.regex\\b' })('Use `vale.regex(p)`.'));
	assert.ok(matcher({ text: 'glob' })('Pass a Glob instead.'));
	assert.ok(!matcher({ text: 'glob' })('Pass `--glob` or globbing.'));
	assert.equal(matcher({ word: 'x' }), null);
});

test('reports a broken concept table', () => {
	const problems = checkConcepts(
		[
			{ id: 'a', home: 'keys/missing.md', terms: [{ code: 'a' }] },
			{ id: 'b', home: 'topics/.vale.ini.md#nope', terms: [] },
			{ id: 'c', home: 'keys/stylespath.md', terms: [{ word: 'c' }], except: ['gone.md'] },
			{ id: 'c', home: 'keys/stylespath.md', terms: [{ code: 'c' }] }
		],
		docsDir
	);
	assert.deepEqual(problems, [
		'a: no such page keys/missing.md',
		'b: no heading #nope in topics/.vale.ini.md',
		'b: no terms',
		'c: unknown term {"word":"c"}',
		'c: except names no page gone.md',
		'c: listed twice'
	]);
});

test('the repository table is valid', () => {
	const repo = join(here, '..');
	const table = JSON.parse(
		readFileSync(join(repo, 'script', 'data', 'docs-concepts.json'), 'utf8')
	);
	assert.deepEqual(checkConcepts(table.concepts, join(repo, 'docs')), []);
});
