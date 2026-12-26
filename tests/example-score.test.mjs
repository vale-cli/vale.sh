import { test } from 'node:test';
import assert from 'node:assert/strict';
import { byExample, exampleScore } from '../src/lib/data/example-score.ts';

const team = (name, practices = [], rest = {}) => ({
	name,
	practices: new Set(practices),
	studied: false,
	runs30: null,
	stars: null,
	...rest
});

test('a team with nothing recorded scores zero', () => {
	assert.equal(exampleScore(team('a')), 0);
});

test('a second CI system does not score again', () => {
	assert.equal(
		exampleScore(team('a', ['action', 'gitlabci'])),
		exampleScore(team('b', ['gitlabci']))
	);
});

test('styles and formats do not score', () => {
	assert.equal(exampleScore(team('a', ['google', 'md', 'strict'])), 0);
});

test('a case study and recent runs both add to the score', () => {
	const base = exampleScore(team('a', ['action']));
	assert.ok(exampleScore(team('a', ['action'], { studied: true })) > base);
	assert.ok(exampleScore(team('a', ['action'], { runs30: 5 })) > base);
	assert.equal(exampleScore(team('a', ['action'], { runs30: 0 })), base);
});

test('practices outrank stars; stars, then names, break ties', () => {
	const sorted = [
		team('famous', [], { stars: 90000 }),
		team('b', ['action']),
		team('a', ['action']),
		team('starred', ['action'], { stars: 10 }),
		team('full', ['action', 'house', 'agents'])
	].sort(byExample);
	assert.deepEqual(
		sorted.map((t) => t.name),
		['full', 'starred', 'a', 'b', 'famous']
	);
});
