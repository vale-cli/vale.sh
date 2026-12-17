/**
 * Stars and downloads for the packages in packages.json.
 *
 * script/packages.mjs writes them to package-stats.json on every build. They
 * change daily, so git ignores that file; a checkout that hasn't built yet
 * has none, and the pages leave the counts out.
 */
type Stats = { stars?: number; downloads?: number };

const files = import.meta.glob<Record<string, Stats>>('./package-stats.json', {
	eager: true,
	import: 'default'
});
const stats = Object.values(files)[0] ?? {};

/** `pkg` with its stars and downloads, when the build has them. */
export const withStats = <T extends { name: string }>(pkg: T): T & Stats => ({
	...pkg,
	...stats[pkg.name]
});
