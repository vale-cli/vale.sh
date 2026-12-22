import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// The Site style needs a Vale binary; without one there is nothing to run.
let vale = true;
try {
	execFileSync('vale', ['-v']);
} catch {
	vale = false;
}

const lint = (path) => {
	const out = execFileSync(
		'vale',
		['--config=tests/data/site/.vale.ini', '--output=JSON', '--no-exit', path],
		{ encoding: 'utf8' }
	);
	// A synced package can add its own rules to every Markdown file (ValeCLI's
	// .vale-config does), so only the Site style's alerts count here.
	return Object.values(JSON.parse(out || '{}'))
		.flat()
		.filter((a) => a.Check.startsWith('Site.'));
};

test('each rule reports what is out of the voice', { skip: !vale }, () => {
	assert.deepEqual(
		lint('tests/data/site/off.md').map((a) => `${a.Line}:${a.Check}`),
		[
			'3:Site.Parentheses',
			'3:Site.Colon',
			'5:Site.Contractions',
			'7:Site.FirstPerson',
			'9:Site.ShortPairs'
		]
	);
});

test('copy in the voice is left alone', { skip: !vale }, () => {
	assert.deepEqual(lint('tests/data/site/on.md'), []);
});

// The habits are rare in the 2022 writing, not absent: a colon or a missing
// contraction turns up there less than once per 1,000 words. The 2026 copy the
// style was measured against has 7.8 colons per 1,000 words. The corpus is
// every documentation page at the last commit before ChatGPT (d8241fdd).
test('the 2022 corpus rarely does what the voice reports', { skip: !vale }, () => {
	const alerts = lint('tests/data/site/corpus');
	const count = (check) => alerts.filter((a) => a.Check === check).length;
	const words = 9146;

	assert.equal(count('Site.FirstPerson'), 0);
	assert.ok(count('Site.ShortPairs') <= 1, 'short pairs');
	assert.ok((count('Site.Colon') / words) * 1000 < 1.7, 'colons');
	assert.ok((count('Site.Contractions') / words) * 1000 < 1, 'contractions');
});

// /features/scripts prints the rule and a run of it.
test('the scripts page shows the rule as it is', { skip: !vale }, () => {
	const page = readFileSync('src/routes/features/scripts/+page.server.ts', 'utf8');
	const rule = readFileSync('.github/styles/Site/ShortPairs.yml', 'utf8');
	assert.ok(page.includes(rule.slice(rule.indexOf('extends:')).trim()));

	const out = execFileSync('vale', ['--no-global', 'overview.md'], {
		cwd: 'tests/data/pairs',
		encoding: 'utf8',
		env: { ...process.env, NO_COLOR: '1' }
	});
	assert.ok(page.includes(out.replace(/[ \t]+$/gm, '').replace(/^\n+|\n+$/g, '')), out);
});
