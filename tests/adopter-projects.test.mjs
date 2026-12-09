import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { checkProjects, projectKey, rollUp } from '../script/adopter-projects.mjs';

const company = {
	name: 'Canonical',
	url: 'https://documentation.ubuntu.com/sphinx-stack/',
	projects: [
		{
			name: 'Ubuntu Desktop documentation',
			context: 'Runs the Vale Action on every docs pull request.',
			url: 'https://github.com/ubuntu/ubuntu-desktop-documentation/blob/main/.vale.ini',
			repo: 'github.com/ubuntu/ubuntu-desktop-documentation'
		}
	]
};

describe('checkProjects', () => {
	it('accepts an entry with no projects', () => {
		assert.deepEqual(checkProjects({ name: 'A', url: 'https://a.example' }), []);
	});

	it('accepts a well-formed project', () => {
		assert.deepEqual(checkProjects(company), []);
	});

	it('rejects an empty list', () => {
		assert.match(checkProjects({ ...company, projects: [] })[0], /non-empty/);
	});

	it('names missing fields, unknown fields, and a bad repo', () => {
		const errors = checkProjects({
			...company,
			projects: [{ name: 'X', url: 'http://x.example', repo: 'x/y', icon: 'x' }]
		});
		assert.ok(errors.some((e) => /missing "context"/.test(e)));
		assert.ok(errors.some((e) => /unknown field "icon"/.test(e)));
		assert.ok(errors.some((e) => /url must be https/.test(e)));
		assert.ok(errors.some((e) => /repo "x\/y"/.test(e)));
	});

	it('wants context to be a sentence', () => {
		const p = { ...company.projects[0], context: 'No period' };
		assert.match(checkProjects({ ...company, projects: [p] })[0], /complete sentence/);
	});

	it('rejects a project that repeats the company or another project', () => {
		const p = company.projects[0];
		const errors = checkProjects({
			...company,
			projects: [p, { ...p }, { ...p, name: 'Canonical', url: company.url }]
		});
		assert.equal(errors.filter((e) => /duplicate name/.test(e)).length, 2);
		assert.equal(errors.filter((e) => /duplicate url/.test(e)).length, 2);
	});
});

describe('projectKey', () => {
	it('joins the company and project names', () => {
		assert.equal(projectKey('NVIDIA', 'Elements'), 'NVIDIA / Elements');
	});
});

describe('rollUp', () => {
	it('is null when no repo was read', () => {
		assert.equal(rollUp(null, [null, { missing: true }]), null);
	});

	it('takes CI from any repo, the earliest date, and summed runs', () => {
		const main = { ci: false, preCommit: false, since: '2023-04-01', runs30: 10 };
		const projects = [
			{ ci: true, preCommit: false, since: '2021-01-15', runs30: 5 },
			{ ci: false, preCommit: true, since: null, runs30: null },
			null
		];
		assert.deepEqual(rollUp(main, projects), {
			ci: true,
			preCommit: true,
			since: '2021-01-15',
			runs30: 15
		});
	});

	it('counts a project when the main repo was not read', () => {
		const r = rollUp(null, [{ ci: true, since: '2024-02-02', runs30: 3 }]);
		assert.deepEqual(r, { ci: true, preCommit: false, since: '2024-02-02', runs30: 3 });
	});

	it('leaves runs null when no repo reported any', () => {
		assert.equal(rollUp({ ci: false, runs30: null }, []).runs30, null);
	});
});
