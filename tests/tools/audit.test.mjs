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
