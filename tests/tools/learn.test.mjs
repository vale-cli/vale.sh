import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { zipSync, strToU8 } from 'fflate';
import { judge, stage, starter } from '../../src/lib/learn/course.ts';
import { chapters, exercises } from '../../src/lib/learn/index.ts';

/*
	The course under /learn. Every code exercise is run by the browser engine:
	the file it opens with must not pass, and its solution must. Skipped until
	script/wasm.mjs has staged the engine.
*/
after(() => setImmediate(() => process.exit()));

const alert = (Line, Match, Check = 'House.Rule', Severity = 'warning') => ({
	Line,
	Match,
	Check,
	Severity,
	Span: [1, 1],
	Message: ''
});

const sample = {
	kind: 'code',
	styles: { 'House/Rule.yml': 'a' },
	config: 'StylesPath = styles\n\n[*.md]\nBasedOnStyles = House\n',
	text: 'One two.\n',
	edit: 'House/Rule.yml',
	expect: [
		{ line: 1, match: 'One' },
		{ line: 1, match: 'two', severity: 'error' }
	]
};

test('judge passes on exactly the expected alerts', () => {
	const both = [alert(1, 'One'), alert(1, 'two', 'House.Rule', 'error')];
	assert.equal(judge(sample, both, '').pass, true);

	const lower = judge(sample, [alert(1, 'One'), alert(1, 'two')], '');
	assert.equal(lower.pass, false);
	assert.deepEqual(
		lower.goals.map((g) => g.met),
		[true, false]
	);
	assert.equal(lower.extra.length, 1);

	const more = judge(sample, [...both, alert(1, 'One')], '');
	assert.equal(more.pass, false);
	assert.equal(more.extra.length, 1);
});

test('judge reads an expected message and fix', () => {
	const ex = { ...sample, expect: [{ line: 1, match: 'One', message: 'Say it.', fix: '' }] };
	const found = { ...alert(1, 'One'), Message: 'Say it.' };
	assert.equal(judge(ex, [found], '').pass, false);
	assert.equal(judge(ex, [{ ...found, Action: { Name: 'remove', Params: null } }], '').pass, true);
	assert.equal(
		judge(ex, [{ ...found, Message: 'No.', Action: { Name: 'remove', Params: null } }], '').pass,
		false
	);
});

test('judge holds an edited document to the phrases it keeps', () => {
	const ex = { ...sample, edit: 'text', expect: [], keep: ['two'] };
	assert.equal(judge(ex, [], 'One two.').pass, true);
	assert.deepEqual(judge(ex, [], '').dropped, ['two']);
});

test('stage puts the edited file in place and points the StylesPath at the root', () => {
	const rule = stage(sample, 'b', '/x');
	assert.equal(rule.files['House/Rule.yml'], 'b');
	assert.match(rule.config, /^StylesPath = \/x\n/);
	assert.doesNotMatch(rule.config, /StylesPath = styles/);

	const config = stage({ ...sample, edit: 'config' }, 'StylesPath = other\n[*]\n', '/x');
	assert.equal(config.config, 'StylesPath = /x\n[*]\n');

	const bare = stage({ ...sample, styles: {}, edit: 'text' }, 'Text.', '/x');
	assert.doesNotMatch(bare.config, /StylesPath/);
	assert.equal(bare.text, 'Text.');
});

test('every exercise is well formed', () => {
	const ids = new Set();
	for (const c of chapters) {
		for (const ex of c.exercises) {
			assert.ok(!ids.has(ex.id), `${ex.id}: used twice`);
			ids.add(ex.id);
			assert.ok(ex.id.startsWith(`${c.id}/`), `${ex.id}: not under ${c.id}`);
			if (ex.kind === 'choice') {
				assert.equal(ex.options.filter((o) => o.correct).length, 1, `${ex.id}: one right answer`);
				for (const o of ex.options) assert.ok(o.feedback, `${ex.id}: an option has no feedback`);
			}
			if (ex.kind === 'code') {
				assert.notEqual(starter(ex), undefined, `${ex.id}: nothing to edit at ${ex.edit}`);
				assert.notEqual(starter(ex), ex.solution, `${ex.id}: opens solved`);
				assert.ok(ex.hint, `${ex.id}: no hint`);
			}
		}
	}
});

const staged = existsSync('static/wasm/vale-tools.wasm');

test('every code exercise opens unsolved and its solution passes', { skip: !staged }, async () => {
	const require = createRequire(import.meta.url);
	const zips = new Map();
	let got;
	let reply;
	globalThis.self = globalThis;
	globalThis.importScripts = (url) => require(`${process.cwd()}/static${url}`);
	globalThis.postMessage = (data) => {
		reply = data;
		got?.();
	};
	const realFetch = globalThis.fetch;
	globalThis.fetch = async (url) => new Response(zips.get(url) ?? readFileSync(`static${url}`));

	let id = 0;
	const run = async (ex, edited) => {
		const root = `/learn/${++id}`;
		const project = stage(ex, edited, root);
		const packages = [];
		if (Object.keys(project.files).length) {
			const url = `${root}.zip`;
			zips.set(
				url,
				zipSync(Object.fromEntries(Object.entries(project.files).map(([p, t]) => [p, strToU8(t)])))
			);
			packages.push({ url, prefix: root });
		}
		const done = new Promise((r) => (got = r));
		globalThis.onmessage({
			data: { id, text: project.text, format: project.format, config: project.config, packages }
		});
		await done;
		assert.equal(reply.error, undefined, `${ex.id}: ${reply.error}`);
		return { verdict: judge(ex, reply.alerts, edited), alerts: reply.alerts };
	};
	const show = (alerts) =>
		alerts.map((a) => `${a.Line}:${a.Span[0]} ${a.Severity} ${a.Check} '${a.Match}'`).join('\n');

	try {
		require(`${process.cwd()}/static/workers/vale.js`);
		for (const ex of exercises().filter((e) => e.kind === 'code')) {
			const before = await run(ex, starter(ex));
			assert.equal(before.verdict.pass, false, `${ex.id} opens solved`);
			const solved = await run(ex, ex.solution);
			assert.equal(
				solved.verdict.pass,
				true,
				`${ex.id}: its solution reports\n${show(solved.alerts)}`
			);
		}
	} finally {
		globalThis.fetch = realFetch;
	}
});
