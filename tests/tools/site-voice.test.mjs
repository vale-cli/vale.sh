import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { createDetector } from '../../src/lib/tools/aitells.ts';
import { siteRules } from '../../src/lib/tools/site-voice.ts';

const yaml = (name) => parse(readFileSync(`.github/styles/Site/${name}.yml`, 'utf8'));

test('each browser rule matches its YAML', () => {
	for (const rule of siteRules) {
		const source = yaml(rule.name);
		assert.equal(rule.extends, source.extends, rule.name);
		assert.equal(rule.level, source.level, rule.name);
		assert.equal(rule.message, source.message, rule.name);
		if (source.tokens) assert.deepEqual(rule.tokens, source.tokens, rule.name);
		if (source.swap) assert.deepEqual(Object.fromEntries(rule.swap), source.swap, rule.name);
		assert.equal(Boolean(rule.nonword), Boolean(source.nonword), rule.name);
		assert.equal(Boolean(rule.ignorecase), Boolean(source.ignorecase), rule.name);
	}
});

// The same fixtures as tests/site-style.test.mjs, which runs Vale on them.
const lines = (file) => {
	const text = readFileSync(`tests/data/site/${file}`, 'utf8');
	return createDetector({ rules: siteRules })
		.scan(text)
		.map((f) => `${text.slice(0, f.from).split('\n').length}:${f.rule}`);
};

test('the browser reports what Vale reports', () => {
	assert.deepEqual(lines('off.md'), ['3:Colon', '5:Contractions', '7:FirstPerson']);
	assert.deepEqual(lines('on.md'), []);
});
