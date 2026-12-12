import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOMParser, parseHTML } from 'linkedom';
import { readFile } from '../../src/lib/tools/files.ts';

// The browser's parser and node types, for Node.
globalThis.DOMParser = DOMParser;
globalThis.Node = parseHTML('<p></p>').Node;

test('an HTML piece keeps its headings and its bold as Markdown', async () => {
	const page =
		'<html><body><h2>Why</h2><p>The cache is <strong>always</strong> on, <b>really</b>.</p></body></html>';
	const { text } = await readFile(new File([page], 'post.html', { type: 'text/html' }));
	assert.match(text, /## Why/);
	assert.match(text, /\*\*always\*\*/);
	assert.match(text, /\*\*really\*\*/);
});

test('an HTML piece keeps a quote as a Markdown quote', async () => {
	const page =
		'<html><body><p>The rule reads:</p><blockquote><p>The traffic; the surface</p><p>and the weather.</p></blockquote><p>Mine.</p></body></html>';
	const { text } = await readFile(new File([page], 'post.html', { type: 'text/html' }));
	assert.match(text, /^> The traffic; the surface\n>\n> and the weather\.$/m);
	assert.match(text, /^Mine\.$/m);
});
