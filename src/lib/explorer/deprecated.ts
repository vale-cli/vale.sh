/** A package the library lists, as far as its deprecation goes. */
export type Listed = { name: string; description: string; deprecated?: { by: string } };

/** What each package replaces, by the name of the one that replaces them. */
export function replacements(packages: Listed[]): Map<string, string[]> {
	const out = new Map<string, string[]>();
	for (const p of packages) {
		if (p.deprecated) out.set(p.deprecated.by, [...(out.get(p.deprecated.by) ?? []), p.name]);
	}
	return out;
}

/**
 * Whether a search lists the package. A deprecated one is listed only to a
 * search for its name, so a project that still uses it finds what replaced it.
 */
export function listed(p: Listed, query: string): boolean {
	const q = query.trim().toLowerCase();
	if (p.deprecated) return !!q && p.name.toLowerCase().includes(q);
	return !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
}
