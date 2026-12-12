import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grade, report } from '../../src/lib/tools/audit.ts';

const finding = (kind, rule, extra = {}) => ({
	rule,
	extends: 'existence',
	kind,
	reason: '',
	fix: '',
	...extra
});

const audit = (findings, rulesAudited = 10) => ({ findings, count: findings.length, rulesAudited });

test('correctness is scored as the share of rules with no defect', () => {
	const [upgrade, correctness, performance] = report(
		audit([
			finding('correctness', 'S.A', { check: 'no-op-group' }),
			finding('correctness', 'S.A', { check: 'straddling-range' }),
			finding('correctness', 'S.B', { check: 'no-op-group' }),
			finding('performance', 'S.C', { costClass: 'scope' })
		])
	);
	// Two findings on one rule count that rule once.
	assert.deepEqual([correctness.score, correctness.findings, correctness.rules], [80, 3, 2]);
	// An upgrade is an offer and a cost is a measurement: neither is scored.
	assert.equal(upgrade.score, undefined);
	assert.equal(performance.score, undefined);
	assert.deepEqual([performance.findings, performance.rules], [1, 1]);
});

test('a spelling note is listed under correctness but not scored', () => {
	const [, correctness] = report(
		audit([
			finding('correctness', 'S.A', { check: 'misspelled-text' }),
			finding('correctness', 'S.B', { check: 'misspelled-text' }),
			finding('correctness', 'S.B', { check: 'no-op-group' })
		])
	);
	assert.deepEqual(
		[correctness.score, correctness.defects, correctness.findings, correctness.rules],
		[90, 1, 3, 2]
	);
});

test('a finding over several rules counts each of them', () => {
	const [upgrade] = report(
		audit([
			finding('upgrade', '', { check: 'no-tests', rules: ['S.A', 'S.B', 'S.C', 'S.D', 'S.E'] })
		])
	);
	assert.deepEqual([upgrade.findings, upgrade.rules, upgrade.rows[0].rules], [1, 5, 5]);
});

test('findings group by check, then by cost class, in the order found', () => {
	const [, correctness, performance] = report(
		audit([
			finding('correctness', 'S.A', { check: 'no-op-group' }),
			finding('correctness', 'S.B', { check: 'straddling-range' }),
			finding('correctness', 'S.C', { check: 'no-op-group' }),
			finding('performance', 'S.D', { costClass: 'pattern' })
		])
	);
	assert.deepEqual(
		correctness.rows.map((r) => [r.id, r.findings.length]),
		[
			['no-op-group', 2],
			['straddling-range', 1]
		]
	);
	assert.equal(performance.rows[0].id, 'pattern');
});

test('unread rules are listed only when there are some, and never scored', () => {
	assert.deepEqual(
		report(audit([])).map((c) => c.id),
		['upgrade', 'correctness', 'performance']
	);
	const unread = report(audit([finding('audit', 'S.A')])).at(-1);
	assert.equal(unread.id, 'audit');
	assert.equal(unread.score, undefined);
});

test('a style with no rules has no defects', () => {
	assert.equal(report(audit([], 0))[1].score, 100);
});

test('bands', () => {
	assert.deepEqual([0, 49, 50, 89, 90, 100].map(grade), [
		'fail',
		'fail',
		'average',
		'average',
		'pass',
		'pass'
	]);
});

test('audits share one worker, and a later audit replaces one still running', async () => {
	const { audit: run, release } = await import('../../src/lib/tools/audit.ts');
	const made = [];
	class FakeWorker {
		constructor() {
			this.sent = [];
			this.ended = false;
			made.push(this);
		}
		postMessage(data) {
			this.sent.push(data);
		}
		terminate() {
			this.ended = true;
		}
		answer(data) {
			this.onmessage({ data: { id: this.sent.at(-1).id, ...data } });
		}
	}
	const real = globalThis.Worker;
	globalThis.Worker = FakeWorker;
	try {
		const first = run({ packages: ['a.zip'] });
		made[0].answer({ audit: audit([]) });
		assert.equal((await first).count, 0);

		// The engine is compiled once: the second audit goes to the same worker,
		// and a style that fails to read doesn't cost the engine.
		const second = run({ packages: ['b.zip'] });
		made[0].answer({ error: 'no rules' });
		await assert.rejects(second, /no rules/);
		assert.equal(made.length, 1);
		assert.equal(made[0].ended, false);

		// One that is still running is ended, with its worker, by the next.
		const slow = run({ packages: ['c.zip'] });
		const next = run({ packages: ['d.zip'] });
		await assert.rejects(slow, /replaced/);
		assert.equal(made[0].ended, true);
		assert.equal(made.length, 2);
		made[1].answer({ audit: audit([]) });
		await next;

		// A worker that dies is not kept.
		const dying = run({ packages: ['e.zip'] });
		made[1].onerror({ message: '' });
		await assert.rejects(dying, /the worker failed/);
		run({ packages: ['f.zip'] }).catch(() => {});
		assert.equal(made.length, 3);

		release();
		assert.equal(made[2].ended, true);
	} finally {
		globalThis.Worker = real;
	}
});

test('a worker whose stack overflows hands the audit to the page', async () => {
	const { audit: run, release } = await import('../../src/lib/tools/audit.ts');
	release();
	let workers = 0;
	class Overflowing {
		constructor() {
			workers++;
		}
		postMessage({ id }) {
			queueMicrotask(() =>
				this.onmessage({
					data: { id, error: 'the engine failed as it started: Maximum call stack size exceeded.' }
				})
			);
		}
		terminate() {}
	}
	// The page's side: two scripts, the second of which takes the port.
	const loaded = [];
	const names = ['Worker', 'window', 'document', 'sessionStorage'];
	const real = names.map((n) => Object.getOwnPropertyDescriptor(globalThis, n));
	const kept = new Map();
	Object.assign(globalThis, {
		Worker: Overflowing,
		window: globalThis,
		sessionStorage: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) },
		document: {
			createElement: () => ({}),
			head: {
				append(el) {
					loaded.push(el.src);
					if (el.src === '/workers/vale.js') {
						const port = globalThis.valePort;
						port.onmessage = ({ data }) => port.postMessage({ id: data.id, audit: audit([]) });
					}
					queueMicrotask(el.onload);
				}
			}
		}
	});
	try {
		assert.equal((await run({ packages: ['a.zip'] })).count, 0);
		assert.deepEqual(loaded, ['/wasm/wasm_exec.js', '/workers/vale.js']);
		assert.equal(kept.get('vale-engine-inline'), '1');

		// The next audit goes straight to the page, and the scripts load once.
		await run({ packages: ['b.zip'] });
		assert.equal(workers, 1);
		assert.equal(loaded.length, 2);
	} finally {
		names.forEach((n, i) =>
			real[i] ? Object.defineProperty(globalThis, n, real[i]) : delete globalThis[n]
		);
		delete globalThis.valePort;
	}
});
