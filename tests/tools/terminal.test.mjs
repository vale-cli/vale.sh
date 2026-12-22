import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import {
	about,
	others,
	reading,
	segments,
	shell,
	summary
} from '../../src/lib/terminal-session.ts';
import { skipped } from '../../script/terminal/skips.mjs';
import { real } from '../../script/terminal/real.mjs';

const demo = JSON.parse(readFileSync('src/lib/data/terminal.json', 'utf8'));

const alert = (Line, Span, Severity = 'warning', Check = 'Demo.X') => ({
	Action: { Name: '', Params: null },
	Span,
	Check,
	Description: '',
	Link: '',
	Message: 'A message.',
	Severity,
	Match: '',
	Line
});

test('the summary counts each level as Vale words it', () => {
	assert.equal(
		summary([
			alert(1, [1, 2], 'error'),
			alert(2, [1, 2]),
			alert(3, [1, 2]),
			alert(4, [1, 2], 'suggestion')
		]),
		'1 error, 2 warnings and 1 suggestion in 1 file.'
	);
	assert.equal(summary([]), '0 errors, 0 warnings and 0 suggestions in 0 files.');
});

test('each run is shown as a reader would type it', () => {
	assert.equal(shell({ args: ['a.md'] }), 'vale a.md');
	assert.equal(shell({ args: ['--output=JSON', 'a.md'] }), 'vale --output=JSON a.md');
	assert.equal(
		shell({ args: ["--filter=.Level in ['error']", 'a.md'] }),
		`vale --filter=".Level in ['error']" a.md`
	);
	assert.equal(shell({ args: ['--output=a b.tmpl', 'a.md'] }), 'vale --output="a b.tmpl" a.md');
	assert.equal(about('3:1 suggestion A message. Demo.X', [alert(3, [1, 2])]), 0);
	assert.equal(about('nothing here', [alert(3, [1, 2])]), -1);
});

test('segments cut a line on code points and keep every character', () => {
	const doc = 'An émoji 🎉 and login here\n';
	const rows = segments({
		doc,
		alerts: [alert(1, [12, 14])],
		skips: [{ check: 'Demo.X', line: 1, span: [16, 20], text: 'login' }]
	});
	assert.equal(rows[0].map((s) => s.text).join(''), doc.trim());
	assert.deepEqual(
		rows[0].filter((s) => s.kind !== 'text').map((s) => [s.kind, s.text]),
		[
			['alert', 'and'],
			['skip', 'login']
		]
	);
});

test('a near miss is a match that no alert covers', () => {
	const doc = 'To login, open the login page.\n';
	const found = skipped(doc, [alert(1, [1, 8], 'error', 'Demo.Login')], {
		'Demo.Login': { skips: ['login'] }
	});
	assert.deepEqual(found, [{ check: 'Demo.Login', line: 1, span: [20, 24], text: 'login' }]);
});

test('every format, rule and output is in the committed demo', () => {
	assert.deepEqual(
		demo.formats.map((f) => f.label),
		['Markdown', 'Commit', 'Rust']
	);
	// Every rule reports somewhere, and the markup rules where they should.
	const rules = readdirSync('script/terminal/styles')
		.filter((style) => !style.startsWith('.') && !['config', 'Scopes'].includes(style))
		.flatMap((style) =>
			readdirSync(`script/terminal/styles/${style}`).map(
				(name) => `${style}.${name.replace(/\.yml$/, '')}`
			)
		);
	assert.ok(rules.length);
	for (const check of rules) {
		assert.ok(
			demo.formats.some((f) => f.alerts.some((a) => a.Check === check)),
			`${check} reports nothing`
		);
	}
	const reports = (id, check) =>
		demo.formats.find((f) => f.id === id).alerts.some((a) => a.Check === check);
	assert.ok(reports('md', 'Demo.Anchors'));
	assert.ok(reports('commit', 'Git.Period'));
	assert.ok(reports('rs', 'Demo.Headings'), 'a heading in a doc comment');
	for (const f of demo.formats) {
		assert.deepEqual(
			f.runs.map((r) => r.id),
			['cli', 'github', 'agent', 'markdown'],
			f.id
		);
	}
});

for (const session of demo.formats) {
	test(`${session.label}: each line, span and near miss is the document's`, () => {
		const rows = segments(session);
		const lines = session.doc.replace(/\n$/, '').split('\n');
		rows.forEach((segs, i) => assert.equal(segs.map((s) => s.text).join(''), lines[i]));
		for (const a of session.alerts) {
			assert.ok(demo.notes[a.Check], `${a.Check} has no note`);
			const text = [...lines[a.Line - 1]].slice(a.Span[0] - 1, a.Span[1]).join('');
			assert.equal(text, a.Match);
		}
		// A printed line is tied to an alert by its message, so each is the only one.
		const messages = session.alerts.map((a) => a.Message);
		assert.equal(new Set(messages).size, messages.length);
	});

	test(`${session.label}: the laid-out output says what Vale printed`, () => {
		const run = (id) => session.runs.find((r) => r.id === id);

		// CLI: each row has the alert's place, level, message and rule, in order.
		const rows = run('cli')
			.stdout.split('\n')
			.filter((l) => /^ \d+:\d+ /.test(l))
			.map((l) => l.trim().split(/\s{2,}/));
		assert.deepEqual(
			rows,
			session.alerts.map((a) => [`${a.Line}:${a.Span[0]}`, a.Severity, a.Message, a.Check])
		);
		assert.ok(run('cli').stdout.includes(summary(session.alerts)));

		for (const r of session.runs) {
			assert.ok(r.stdout.trim(), `${r.id} printed nothing`);
			assert.equal(r.args.at(-1), session.path);
		}
		for (const r of session.runs.filter((r) => r.template)) {
			assert.ok(existsSync(`script/terminal/templates/${r.template}`), `${r.template} is missing`);
			assert.ok(r.args.includes(`--output=templates/${r.template}`));
			// Every alert is named on a line, so each can be chosen from the output.
			const lines = r.stdout.split('\n');
			session.alerts.forEach((a, i) =>
				assert.ok(
					lines.some((l) => about(l, session.alerts) === i),
					`${r.id} never names ${a.Check}`
				)
			);
		}
	});
}

test('each alert the hero shows has its rule, and the one it opens on is a script', () => {
	for (const { Check } of demo.formats.find((f) => f.id === 'md').alerts) {
		const file = `script/terminal/styles/${Check.replace('.', '/')}.yml`;
		assert.equal(demo.rules[Check], readFileSync(file, 'utf8'));
	}
	assert.match(demo.rules['Demo.Anchors'], /^extends: script$/m);
	assert.match(demo.rules['Demo.Anchors'], /\nscript: \|\n/);
});

test('the scopes view keeps every character and names what Vale reads', () => {
	const label = (id, line) => reading(demo.formats.find((f) => f.id === id))[line - 1].label;
	for (const f of demo.formats) {
		const lines = f.doc.replace(/\n$/, '').split('\n');
		reading(f).forEach((r, i) => assert.equal(r.parts.map((p) => p.text).join(''), lines[i]));
	}
	// Markdown: a heading, prose, and a code block Vale skips.
	assert.equal(label('md', 1), 'heading');
	assert.equal(label('md', 3), 'paragraph');
	assert.equal(label('md', 12), 'skipped');
	// The commit, through its View: subject, body as Markdown, and trailer.
	assert.equal(label('commit', 1), 'subject');
	assert.equal(label('commit', 3), 'body › paragraph');
	assert.equal(label('commit', 9), 'trailer');
	// Rust: comments read as Markdown, and the code skipped.
	assert.equal(label('rs', 1), 'comment › heading');
	assert.equal(label('rs', 10), 'skipped');
	assert.equal(label('rs', 14), 'comment › paragraph');
	assert.equal(label('rs', 16), 'skipped');
	// Inline code is its own scope, apart from the paragraph around it.
	const md = reading(demo.formats.find((f) => f.id === 'md'));
	assert.deepEqual(md[2].parts.find((p) => p.text === 'just lint')?.scopes, ['code']);
});

test('a space between words in one scope is read with them', () => {
	const words = [
		{ line: 1, span: [1, 2], scopes: ['paragraph'] },
		{ line: 1, span: [4, 5], scopes: ['paragraph'] },
		{ line: 1, span: [9, 12], scopes: ['heading'] }
	];
	assert.deepEqual(reading({ doc: 'ab cd # efgh\n', scopes: words })[0], {
		parts: [
			{ text: 'ab cd', scopes: ['paragraph'] },
			{ text: ' # ', scopes: [] },
			{ text: 'efgh', scopes: ['heading'] }
		],
		label: 'paragraph'
	});
	assert.equal(reading({ doc: '```\n\n', scopes: [] })[0].label, 'skipped');
	assert.equal(reading({ doc: '\n', scopes: [] })[0].label, '');
});

test('each other format links to its page in docs/', () => {
	for (const [name, href] of others) {
		const page = href.replace('https://docs.vale.sh/', '');
		assert.ok(existsSync(`docs/${page}.md`), name);
	}
});

// Each check that names near misses has one in some document.
test('a packaged rule links to its row on its package page', () => {
	const packages = [
		{ name: 'Commits', rules: [{ style: 'SevenRules', name: 'Period' }] },
		{ name: 'Google', rules: [{ style: 'Google', name: 'Headings' }] }
	];
	assert.deepEqual(real(['SevenRules.Period', 'Google.Headings'], packages), [
		{ id: 'SevenRules.Period', href: '/explorer/Commits#SevenRules.Period' },
		{ id: 'Google.Headings', href: '/explorer/Google#Google.Headings' }
	]);
	assert.throws(() => real(['Google.Nope'], packages), /Google\.Nope/);
});

test('the packaged rules each note links to are in the library', () => {
	const packages = JSON.parse(readFileSync('src/lib/data/packages.json', 'utf8'));
	const links = Object.values(demo.notes).flatMap((n) => n.real);
	assert.ok(links.length > 0);
	for (const { id, href } of links) {
		const [pkg] = href.slice('/explorer/'.length).split('#');
		const rules = packages.find((p) => p.name === pkg)?.rules ?? [];
		assert.ok(
			rules.some((r) => `${r.style}.${r.name}` === id),
			`${id} on ${href}`
		);
	}
});

test('every near miss a note names is shown somewhere', () => {
	for (const [check, note] of Object.entries(demo.notes)) {
		if (note.skips.length)
			assert.ok(
				demo.formats.some((f) => f.skips.some((s) => s.check === check)),
				check
			);
	}
});

// Vale itself: $VALE, or `vale` on PATH.
const vale = process.env.VALE ?? 'vale';
// The Rust file is read with the grammar `vale sync` installs, so both are needed.
const found =
	spawnSync(vale, ['--version']).status === 0 &&
	existsSync('script/terminal/styles/config/grammars/rust.wasm');
test('Vale still prints what the committed session shows', { skip: !found }, () => {
	const before = readFileSync('src/lib/data/terminal.json', 'utf8');
	execFileSync('node', ['script/terminal.mjs'], { env: { ...process.env, VALE: vale } });
	assert.equal(readFileSync('src/lib/data/terminal.json', 'utf8'), before);
});
