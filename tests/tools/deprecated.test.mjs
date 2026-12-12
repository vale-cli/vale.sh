import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listed, replacements } from '../../src/lib/explorer/deprecated.ts';

const old = { name: 'Markdown', description: 'Markdown linters.', deprecated: { by: 'Markup' } };
const now = { name: 'Markup', description: 'Markup rules for every format.' };

test('a deprecated package is listed only to a search for its name', () => {
	assert.equal(listed(old, ''), false);
	assert.equal(listed(old, 'linters'), false);
	assert.equal(listed(old, 'markd'), true);
	assert.equal(listed(now, ''), true);
	assert.equal(listed(now, 'every format'), true);
});

test('a package lists what it replaces', () => {
	const asciidoc = { name: 'AsciiDocLint', description: '', deprecated: { by: 'Markup' } };
	assert.deepEqual(replacements([old, now, asciidoc]).get('Markup'), ['Markdown', 'AsciiDocLint']);
	assert.equal(replacements([now]).size, 0);
});
