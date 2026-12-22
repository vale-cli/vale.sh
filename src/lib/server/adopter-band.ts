import adopters from '$lib/data/adopters.json';
import type { AdopterBand } from '$lib/types/adopter-band';

/**
 * The landing page's adopter band, worked out at build time.
 *
 * The band shows twelve marks and a total. Doing
 * the selection here keeps the full adopter list out of the page's script:
 * the browser gets the twelve entries it draws and nothing else.
 */

type Adopter = {
	name: string;
	category: string;
	context: string;
	url: string;
	github?: string;
	avatar?: string;
	logo?: string;
	icon?: string;
};

const all = adopters as Adopter[];

/*
	A logo wall asserts that a company uses the tool; this band shows where to
	go and check. Each mark's card names the evidence:

	  - a .vale.ini in a public repo  -> the path and the repository
	  - a page the team wrote about   -> the host

	Both are somewhere a reader can open, which is the point.
*/
const CONFIG =
	/^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/[^/]+\/(.*(?:\.vale\.ini|_vale\.ini|vale\.ini))$/;

const REPO = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/?$/;

function receipt(url: string): string {
	const config = CONFIG.exec(url);
	if (config) return `${config[1]} · ${config[2]}`;
	const repo = REPO.exec(url);
	if (repo) return repo[1];
	return new URL(url).hostname.replace(/^www\./, '');
}

/*
	The biggest names, gated by proof: each mark has to land on a real
	config or a CI job, since a visitor who clicks and finds a thin page
	stops believing the rest. The first twelve are shown.
*/
const FEATURED = [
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
	'Texas Instruments'
];

export function adopterBand(): AdopterBand {
	const byName = new Map(all.map((a) => [a.name, a]));

	const marks = FEATURED.slice(0, 12).flatMap((name) => {
		const adopter = byName.get(name);
		if (!adopter) return [];
		return [
			{
				name: adopter.name,
				url: adopter.url,
				context: adopter.context,
				avatar: adopter.avatar,
				logo: adopter.logo,
				receipt: receipt(adopter.url),
				// BrandIcon resolves a Simple Icons glyph, then the avatar, then a
				// monogram. Most entries name their glyph; fall back to the key the
				// name implies for the ones that don't.
				slug: adopter.icon ?? name.toLowerCase().replace(/[^a-z0-9]/g, '')
			}
		];
	});

	return { marks, total: all.length };
}
