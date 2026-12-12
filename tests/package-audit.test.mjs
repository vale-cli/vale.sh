import test from 'node:test';
import assert from 'node:assert/strict';
import { cost, dependencies, summarize } from '../script/audit.mjs';

test('the score is the share of rules with no correctness finding', () => {
	const result = {
		rulesAudited: 10,
		findings: [
			{ kind: 'correctness', rule: 'A.One' },
			{ kind: 'correctness', rule: 'A.One' },
			{ kind: 'correctness', rule: '', rules: ['A.Two', 'A.Three'] },
			{ kind: 'upgrade', rule: 'A.Four' },
			{ kind: 'performance', rule: 'A.Five' }
		]
	};
	assert.deepEqual(summarize(result), { rules: 10, score: 70, defects: 3, upgrades: 1 });
});

test('a spelling note does not lower the score', () => {
	const result = {
		rulesAudited: 4,
		findings: [
			{ kind: 'correctness', rule: 'A.One', check: 'misspelled-text' },
			{ kind: 'correctness', rule: 'A.Two', check: 'no-op-group' }
		]
	};
	assert.deepEqual(summarize(result), { rules: 4, score: 75, defects: 1, upgrades: 0 });
});

test('a package with no rules read scores 100', () => {
	assert.equal(summarize({ rulesAudited: 0, findings: [] }).score, 100);
});

test("a style's time is the engine's plus its own rules'", () => {
	const base = { lintMs: 10 };
	const measured = {
		compileFloorMs: 6,
		rules: [
			{ rule: 'Mine.One', lintMs: 25 },
			{ rule: 'Mine.Two', lintMs: 5 },
			{ rule: 'Std.Latin', lintMs: 40 }
		]
	};
	const std = { compileFloorMs: 4, rules: [{ rule: 'Std.Latin', lintMs: 40 }] };
	assert.deepEqual(cost(measured, base, [std]), { compileMs: 2, lintMs: 40, times: 4 });
	assert.deepEqual(cost(measured, base), { compileMs: 6, lintMs: 80, times: 8 });
});

test('a package names its dependencies in its own .vale.ini', () => {
	const files = {
		'NHS/.vale.ini': 'StylesPath = styles\nPackages = Std, https://example.com/x.zip\n',
		'NHS/styles/NHS/Rule.yml': 'Packages = No'
	};
	assert.deepEqual(dependencies(files), ['Std', 'https://example.com/x.zip']);
});
