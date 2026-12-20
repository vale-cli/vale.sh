import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { extract, fails, isCopy, isProse, lint, report } from '../script/copy.mjs';

let vale = true;
try {
	execFileSync('vale', ['-v']);
} catch {
	vale = false;
}

test('only the site copy is linted', () => {
	assert.ok(isCopy('src/routes/cms/+page.svelte'));
	assert.ok(isCopy('src/lib/components/landing/Overview.svelte'));
	assert.ok(isCopy('src/lib/data/skills.ts'));
	assert.ok(isCopy('src/lib/features.ts'));
	assert.ok(!isCopy('src/lib/components/blog/VoiceCheck.svelte'));
	assert.ok(!isCopy('src/lib/tools/aitells.ts'));
	assert.ok(!isCopy('src/lib/data/x-posts.ts'));
	assert.ok(!isCopy('src/posts/voices.md'));
	assert.ok(!isCopy('src/app.d.ts'));
});

test('prose is told apart from classes, paths, and code', () => {
	assert.ok(isProse('Pick a sector or a chip, or search.'));
	assert.ok(isProse('Lint 10,000 words in a second.'));
	assert.ok(!isProse('rounded-full border px-4 py-1.5 text-sm'));
	assert.ok(!isProse('hover:bg-muted text-muted-foreground'));
	assert.ok(!isProse('/blog/our-own-voice'));
	assert.ok(!isProse('Two words'));
	assert.ok(!isProse('const x = () => y'));
});

const SVELTE = `<script lang="ts">
	const lede = 'It is the engine, built into Vale.';
	const SAMPLE = 'In today\\'s fast-paced world, it is crucial to delve.';
	const style = 'text-xs font-semibold uppercase tracking-wide';
</script>

<Card title="Every rule ships with a test" class="px-4 font-medium">
	<p>Pick a sector, or search, to open the cards: each one
		<a href="/x">carries</a> the team's context.</p>
	<!-- vale off -->
	<p>I do not want this checked at all.</p>
	<!-- vale on -->
	<p>A word like “delve” is mentioned, not used here.</p>
</Card>
`;

test('the copy in a component, at the lines it starts on', () => {
	assert.deepEqual(extract('src/lib/components/X.svelte', SVELTE), [
		{ line: 2, html: 'It is the engine, built into Vale.' },
		{ line: 7, html: 'Every rule ships with a test' },
		{
			line: 8,
			html: "Pick a sector, or search, to open the cards: each one carries the team's context."
		},
		{ line: 13, html: 'A word like “Q” is mentioned, not used here.' }
	]);
});

test('the strings in a data file', () => {
	const ts = `import x from './x';
export const items = [
	{ slug: 'some-slug-here', title: 'Write a rule as a program.' },
	{ href: '/a/b', body: \`Scripts get \${n} pages to read.\` }
];
`;
	assert.deepEqual(extract('src/lib/data/x.ts', ts), [
		{ line: 3, html: 'Write a rule as a program.' },
		{ line: 4, html: 'Scripts get N pages to read.' }
	]);
});

test('alerts come back at the lines of the source', { skip: !vale }, () => {
	const alerts = lint('src/lib/components/X.svelte', SVELTE).filter(
		(a) => a.Severity !== 'suggestion'
	);
	// The site is held to the Site style alone, so only its habits come back.
	assert.deepEqual(
		alerts.map((a) => `${a.Line}:${a.Check}`),
		['2:Site.Contractions', '8:Site.Colon']
	);
});

test('the page about sponsoring Vale keeps its first person', { skip: !vale }, () => {
	const page = '<p>I wrote Vale in 2017, and I still maintain it.</p>\n';
	const checks = (rel) => lint(rel, page).map((a) => a.Check);
	assert.ok(!checks('src/routes/sponsor/why/+page.svelte').includes('Site.FirstPerson'));
	assert.ok(checks('src/routes/cms/+page.svelte').includes('Site.FirstPerson'));
});

test('the report reads like the plugin hook', () => {
	const alerts = [
		{ Line: 8, Check: 'Site.Colon', Severity: 'warning', Message: 'Use a period.' },
		{ Line: 9, Check: 'Site.Contractions', Severity: 'warning', Message: "Use 'isn't'." },
		{ Line: 9, Check: 'Site.Parentheses', Severity: 'suggestion', Message: 'Add an aside.' }
	];
	assert.equal(report([], 'warning'), null);
	assert.equal(report(alerts, 'error'), null);
	assert.equal(
		report(alerts, 'warning'),
		"Vale reports 2 alert(s) at warning level or above in this file's copy:\n" +
			'  line 8: Site.Colon [warning] — Use a period.\n' +
			"  line 9: Site.Contractions [warning] — Use 'isn't'.\n\n" +
			"Rewrite each one in the site's voice before moving on, keeping the markup and the facts. " +
			'Leave one only where the copy is meant to read that way (a label colon, or a question ' +
			'in the reader’s voice). Do not disable a rule to clear one.'
	);
});

test('a warning fails the command-line run, and a suggestion does not', () => {
	assert.ok(fails([{ Severity: 'warning' }]));
	assert.ok(fails([{ Severity: 'suggestion' }, { Severity: 'error' }]));
	assert.ok(!fails([{ Severity: 'suggestion' }]));
	assert.ok(!fails([]));
});
