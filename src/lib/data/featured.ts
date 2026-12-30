/**
 * The best-known teams on the adopters list, biggest names first. The landing
 * page's band shows the first twelve, and the directory opens on all of them.
 * Each one has to land on a live config, style package, or write-up.
 */
export const FEATURED = [
	'Amazon Web Services',
	'Microsoft',
	'NVIDIA',
	'Epic Games',
	'GitHub',
	'Docker',
	'Red Hat',
	'GitLab',
	'Datadog',
	'MongoDB',
	'Grafana Labs',
	'GOV.UK',
	'Discord',
	'SAP',
	'Spotify',
	'Texas Instruments',
	'NASA',
	'Oracle',
	'AMD',
	'MuleSoft',
	'Splunk',
	'Elastic',
	'DigitalOcean',
	'Palo Alto Networks'
];

const place = new Map(FEATURED.map((name, i) => [name, i]));

/** The featured teams in the order above, then the rest as they came. */
export function featuredFirst<T extends { name: string }>(teams: T[]): T[] {
	const at = (t: T) => place.get(t.name) ?? FEATURED.length;
	return [...teams].sort((a, b) => at(a) - at(b));
}
