/**
 * How many GitHub organizations keep a Vale config in a public repo, past
 * the adopters list. Code search returns at most 1,000 results a query, so
 * each filename is searched by file size, halving a range until it fits.
 */

export const FILENAMES = ['.vale.ini', 'vale.ini', '_vale.ini'];

// Vale's own organizations, which would count themselves.
export const OWN = new Set(['vale-cli', 'errata-ai']);

const CAP = 1000;
const PER_PAGE = 100;
// GitHub indexes files up to 384 KB.
const MAX_SIZE = 384 * 1024;

/**
 * Every search hit for the filenames. `get(q, page)` returns one page of the
 * code search API: `{ total_count, incomplete_results, items }`.
 */
export async function sweep(get, { filenames = FILENAMES, max = MAX_SIZE } = {}) {
	const items = [];
	let incomplete = false;
	async function collect(filename, lo, hi) {
		const q = `filename:${filename} size:${lo}..${hi}`;
		const first = await get(q, 1);
		if (first.total_count > CAP && hi > lo) {
			const mid = Math.floor((lo + hi) / 2);
			await collect(filename, lo, mid);
			await collect(filename, mid + 1, hi);
			return;
		}
		if (first.total_count > CAP || first.incomplete_results) incomplete = true;
		items.push(...first.items);
		const pages = Math.ceil(Math.min(first.total_count, CAP) / PER_PAGE);
		for (let page = 2; page <= pages; page++) {
			const next = await get(q, page);
			if (next.incomplete_results) incomplete = true;
			items.push(...next.items);
		}
	}
	for (const f of filenames) await collect(f, 0, max);
	return { items, incomplete };
}

/**
 * The counts from a sweep's hits: distinct non-fork repos with a config,
 * the organization accounts that own them, and how many of those have two
 * or more. Hits whose file isn't named exactly as searched are dropped.
 */
export function tally(items, { filenames = FILENAMES, own = OWN } = {}) {
	const names = new Set(filenames);
	const repos = new Set();
	const perOrg = new Map();
	for (const item of items) {
		const r = item.repository;
		if (!names.has(item.name) || !r || r.fork) continue;
		const owner = r.owner?.login?.toLowerCase();
		if (!owner || own.has(owner)) continue;
		repos.add(r.full_name.toLowerCase());
		if (r.owner.type !== 'Organization') continue;
		if (!perOrg.has(owner)) perOrg.set(owner, new Set());
		perOrg.get(owner).add(r.full_name.toLowerCase());
	}
	return {
		repos: repos.size,
		orgs: perOrg.size,
		multi: [...perOrg.values()].filter((s) => s.size >= 2).length
	};
}
