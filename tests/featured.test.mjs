import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { FEATURED, featuredFirst } from '../src/lib/data/featured.ts';

const adopters = JSON.parse(
	readFileSync(new URL('../src/lib/data/adopters.json', import.meta.url), 'utf8')
);

describe('featured teams', () => {
	it('are all on the adopters list, once each', () => {
		const names = new Set(adopters.map((a) => a.name));
		assert.deepEqual(
			FEATURED.filter((n) => !names.has(n)),
			[]
		);
		assert.equal(new Set(FEATURED).size, FEATURED.length);
	});

	it('come first, and the rest keep their order', () => {
		const teams = ['Zed', 'NVIDIA', 'Acme', 'Microsoft'].map((name) => ({ name }));
		assert.deepEqual(
			featuredFirst(teams).map((t) => t.name),
			['Microsoft', 'NVIDIA', 'Zed', 'Acme']
		);
		assert.equal(teams[0].name, 'Zed');
	});
});
