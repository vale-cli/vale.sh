import { SvelteSet } from 'svelte/reactivity';

/**
 * The exercises a visitor has finished, kept in their browser. There is no
 * account: clearing site data clears the course.
 */
const KEY = 'vale:learn';

const done = new SvelteSet<string>();
let loaded = false;

function load() {
	if (loaded || typeof localStorage === 'undefined') return;
	loaded = true;
	try {
		for (const id of JSON.parse(localStorage.getItem(KEY) ?? '[]')) done.add(String(id));
	} catch {
		// A value this page didn't write: start over.
	}
}

export const progress = {
	/** Reads what an earlier visit saved. A page calls it once it has mounted. */
	load,
	has: (id: string) => done.has(id),
	count: (ids: string[]) => ids.filter((id) => done.has(id)).length,
	finish(id: string) {
		if (done.has(id)) return;
		done.add(id);
		try {
			localStorage.setItem(KEY, JSON.stringify([...done]));
		} catch {
			// Storage is full or off; the page still shows the exercise done.
		}
	}
};
