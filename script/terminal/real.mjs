/**
 * The packaged rules a demo rule stands in for, as links to their Explorer
 * pages. A name the library doesn't have is an error, so a rule renamed
 * upstream fails the script instead of linking nowhere.
 *
 * @param {string[]} ids rules named as Style.Name, e.g. Microsoft.Headings
 * @param {{ name: string, rules: { style: string, name: string }[] }[]} packages
 * @returns {{ id: string, href: string }[]}
 */
export function real(ids, packages) {
	return ids.map((id) => {
		const pkg = packages.find((p) => p.rules.some((r) => `${r.style}.${r.name}` === id));
		if (!pkg) throw new Error(`${id} isn't a rule in src/lib/data/packages.json`);
		return { id, href: `/explorer/${pkg.name}#${id}` };
	});
}
