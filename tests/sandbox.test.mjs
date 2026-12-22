import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';

// /features/scripts shows what Vale prints when a script goes past a limit.
// These run the same rules, and hold the page to the output. A Vale from
// before v3.32.0 words the errors differently.
const version = spawnSync('vale', ['-v'], { encoding: 'utf8' }).stdout ?? '';
const [, major, minor] = version.match(/(\d+)\.(\d+)\./) ?? [];
const skip = !version || (major && (+major < 3 || (+major === 3 && +minor < 32)));

const page = readFileSync('src/routes/features/scripts/+page.server.ts', 'utf8');

const run = (style) => {
	const { stdout, stderr, status } = spawnSync(
		'vale',
		['--no-global', `--config=${style}.ini`, 'install.md'],
		{ cwd: 'tests/data/sandbox', encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } }
	);
	// v3.32.0 prints a rule's full path, and later versions a relative one.
	const out = (stderr + stdout).replaceAll(`${resolve('tests/data/sandbox')}/`, '').trim();
	return { out, status };
};

const rule = (path) => readFileSync(`tests/data/sandbox/styles/${path}`, 'utf8').trim();

test('a script that reads a file does not load', { skip }, () => {
	const { out, status } = run('Files');
	assert.equal(status, 2);
	assert.ok(page.includes(out), out);
	assert.ok(page.includes(rule('Files/ReadFile.yml')));
});

test('a script that never finishes is skipped', { skip }, () => {
	const { out, status } = run('Loop');
	assert.equal(status, 0);
	assert.ok(page.includes(out), out);
	assert.ok(page.includes(rule('Loop/Forever.yml')));
});
