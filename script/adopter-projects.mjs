/**
 * A company's further projects: the `projects` list on an adopter entry.
 * Shared by the validator (script/adopters.mjs) and the stats script
 * (script/adopters-stats.mjs), so both read the field the same way.
 */

// host/owner/name (or a deeper GitLab group path), no scheme, no trailing path.
export const REPO =
	/^(github\.com|gitlab\.com|gitlab\.wikimedia\.org)\/[A-Za-z0-9_.-]+(\/[A-Za-z0-9_.-]+)+$/;

export const PROJECT_FIELDS = ['name', 'context', 'url', 'repo'];

/** The problems with an entry's `projects`, as messages; empty when it has none. */
export function checkProjects(a) {
	if (a.projects === undefined) return [];
	if (!Array.isArray(a.projects) || a.projects.length === 0) {
		return ['"projects" should be a non-empty list'];
	}
	const errors = [];
	const names = new Set();
	const urls = new Set([a.url]);
	for (const [i, p] of a.projects.entries()) {
		const where = `projects[${i}] ${p?.name ?? '(unnamed)'}`;
		if (!p || typeof p !== 'object') {
			errors.push(`${where}: should be an object`);
			continue;
		}
		for (const field of ['name', 'context', 'url']) {
			if (typeof p[field] !== 'string' || !p[field].trim()) {
				errors.push(`${where}: missing "${field}"`);
			}
		}
		for (const key of Object.keys(p)) {
			if (!PROJECT_FIELDS.includes(key)) errors.push(`${where}: unknown field "${key}"`);
		}
		if (p.context && !/[.!?]$/.test(p.context.trim())) {
			errors.push(`${where}: context should be a complete sentence ending in punctuation`);
		}
		if (p.url && !p.url.startsWith('https://')) errors.push(`${where}: url must be https`);
		if (p.repo !== undefined && !REPO.test(p.repo)) {
			errors.push(`${where}: repo "${p.repo}" should be host/owner/name`);
		}
		if (p.name) {
			if (p.name === a.name || names.has(p.name)) errors.push(`${where}: duplicate name`);
			names.add(p.name);
		}
		if (p.url) {
			if (urls.has(p.url)) errors.push(`${where}: duplicate url`);
			urls.add(p.url);
		}
	}
	return errors;
}

/** The key a project's results are stored under in the stats script. */
export const projectKey = (company, project) => `${company} / ${project}`;

/**
 * What the company shows once its projects are counted: CI if any repo runs
 * Vale in CI, the earliest adoption date, and the workflow runs summed.
 * Each argument is a repo's result, or null when it wasn't read.
 */
export function rollUp(main, projects) {
	const read = [main, ...projects].filter((r) => r && !r.missing);
	if (read.length === 0) return null;
	const dates = read.map((r) => r.since).filter(Boolean);
	const runs = read.map((r) => r.runs30).filter((n) => typeof n === 'number');
	return {
		ci: read.some((r) => r.ci),
		preCommit: read.some((r) => r.preCommit),
		since: dates.length ? dates.sort()[0] : null,
		runs30: runs.length ? runs.reduce((x, y) => x + y, 0) : null
	};
}
