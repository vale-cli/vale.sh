import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { sweep, tally } from '../script/public-orgs.mjs';

const hit = (owner, repo, { type = 'Organization', fork = false, name = '.vale.ini' } = {}) => ({
	name,
	repository: { full_name: `${owner}/${repo}`, fork, owner: { login: owner, type } }
});

describe('tally', () => {
	it('counts repos, organizations, and those with two or more', () => {
		const counts = tally([
			hit('acme', 'docs'),
			hit('acme', 'api'),
			hit('acme', 'docs', { name: 'vale.ini' }),
			hit('Globex', 'site'),
			hit('someone', 'blog', { type: 'User' })
		]);
		assert.deepEqual(counts, { repos: 4, orgs: 2, multi: 1 });
	});

	it("drops forks, Vale's own orgs, and files not named as searched", () => {
		const counts = tally([
			hit('acme', 'fork', { fork: true }),
			hit('vale-cli', 'vale'),
			hit('Errata-AI', 'vale-action'),
			hit('acme', 'x', { name: 'notvale.ini' })
		]);
		assert.deepEqual(counts, { repos: 0, orgs: 0, multi: 0 });
	});
});

describe('sweep', () => {
	// A fake search index: one hit per byte size, so a range's count is its width.
	function index(sizes) {
		const calls = [];
		const get = async (q, page) => {
			calls.push([q, page]);
			const [, lo, hi] = q.match(/size:(\d+)\.\.(\d+)/).map(Number);
			const inRange = sizes.filter((n) => n >= lo && n <= hi);
			const start = (page - 1) * 100;
			return {
				total_count: inRange.length,
				incomplete_results: false,
				items: inRange.slice(start, start + 100).map((n) => hit(`org${n}`, 'r'))
			};
		};
		return { get, calls };
	}

	it('splits a range past the cap and reads every hit once', async () => {
		const sizes = Array.from({ length: 2500 }, (_, i) => i);
		const { get } = index(sizes);
		const { items, incomplete } = await sweep(get, { filenames: ['.vale.ini'], max: 4095 });
		assert.equal(incomplete, false);
		assert.equal(items.length, 2500);
		assert.equal(new Set(items.map((i) => i.repository.full_name)).size, 2500);
	});

	it('pages a range under the cap without splitting it', async () => {
		const { get, calls } = index(Array.from({ length: 250 }, (_, i) => i));
		await sweep(get, { filenames: ['.vale.ini'], max: 1000 });
		assert.deepEqual(
			calls.map(([, page]) => page),
			[1, 2, 3]
		);
	});

	it('marks the sweep incomplete when one size still passes the cap', async () => {
		const { get } = index(Array(1200).fill(7));
		const { incomplete } = await sweep(get, { filenames: ['.vale.ini'], max: 10 });
		assert.equal(incomplete, true);
	});
});
