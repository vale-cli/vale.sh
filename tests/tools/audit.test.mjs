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

test('a score is the share of rules with no finding in the category', () => {
	const [upgrade, correctness, performance] = report(
		audit([
			finding('correctness', 'S.A', { check: 'no-op-group' }),
			finding('correctness', 'S.A', { check: 'straddling-range' }),
			finding('correctness', 'S.B', { check: 'no-op-group' }),
			finding('performance', 'S.C', { costClass: 'scope' })
		])
	);
	assert.deepEqual([upgrade.score, upgrade.clear], [100, 10]);
	// Two findings on one rule count that rule once.
	assert.deepEqual([correctness.score, correctness.clear], [80, 8]);
	assert.deepEqual([performance.score, performance.clear], [90, 9]);
});

test('a finding over several rules counts each of them', () => {
	const [upgrade] = report(
		audit([
			finding('upgrade', '', { check: 'no-tests', rules: ['S.A', 'S.B', 'S.C', 'S.D', 'S.E'] })
		])
	);
	assert.equal(upgrade.score, 50);
	assert.equal(upgrade.rows[0].rules, 5);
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

test('a style with no rules has nothing to change', () => {
	assert.equal(report(audit([], 0))[0].score, 100);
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
