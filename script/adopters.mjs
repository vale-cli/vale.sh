#!/usr/bin/env node
/**
 * Validates src/lib/data/adopters.json, stories.json, press.json, media.json, and
 * events.json, and syncs the GitHub org avatars the adopters reference.
 *
 *   node script/adopters.mjs          # validate only
 *   node script/adopters.mjs --sync   # validate, then download missing avatars
 *
 * Contributors only ever hand-edit the JSON. Anything binary — the avatar PNGs
 * under static/users/avatars — is fetched here from the `github` field, so a
 * pull request never has to include an image. The avatars workflow runs
 * --sync when the list changes on the default branch.
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import * as si from 'simple-icons';
import { REPO, checkProjects } from './adopter-projects.mjs';

const SYNC = process.argv.includes('--sync');

const ADOPTERS = 'src/lib/data/adopters.json';
const PRESS = 'src/lib/data/press.json';
const EVENTS = 'src/lib/data/events.json';
const STORIES = 'src/lib/data/stories.json';
const AVATAR_DIR = 'static/users/avatars';
const LOGO_DIR = 'static/users';

const CATEGORIES = [
	'AI & machine learning',
	'Cloud & infrastructure',
	'Data & observability',
	'Developer tools',
	'Enterprise software',
	'Hardware & semiconductors',
	'Open source & communities',
	'Academia & public sector',
	'Web3 & blockchain'
];

// Published work and coverage; posts, talks, and videos go in media.json.
const PRESS_TYPES = ['book', 'paper', 'article', 'newsletter'];

const ADOPTER_FIELDS = [
	'name',
	'category',
	'context',
	'url',
	'icon',
	'github',
	'avatar',
	'logo',
	'repo',
	'projects'
];
const PRESS_FIELDS = ['type', 'title', 'subtitle', 'outlet', 'author', 'year', 'url'];
const STORY_FIELDS = ['name', 'figure', 'label', 'detail', 'url'];
const EVENT_FIELDS = ['title', 'host', 'date', 'endDate', 'time', 'location', 'url'];

const errors = [];
const notes = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);

/** Simple Icons keys are the title, lowercased with non-alphanumerics stripped. */
const iconSlugs = new Set(
	Object.keys(si)
		.filter((k) => k.startsWith('si'))
		.map((k) => si[k].title.toLowerCase().replace(/[^a-z0-9]/g, ''))
);

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));

// ---------------------------------------------------------------- adopters

const adopters = read(ADOPTERS);
const seenNames = new Map();
const seenUrls = new Map();

for (const [i, a] of adopters.entries()) {
	const where = `adopters[${i}] ${a.name ?? '(unnamed)'}`;

	for (const field of ['name', 'category', 'context', 'url']) {
		if (typeof a[field] !== 'string' || !a[field].trim()) fail(where, `missing "${field}"`);
	}
	for (const key of Object.keys(a)) {
		if (!ADOPTER_FIELDS.includes(key)) fail(where, `unknown field "${key}"`);
	}

	if (a.category && !CATEGORIES.includes(a.category)) {
		fail(where, `category "${a.category}" is not one of: ${CATEGORIES.join(', ')}`);
	}
	if (a.context && !/[.!?]$/.test(a.context.trim())) {
		fail(where, 'context should be a complete sentence ending in punctuation');
	}
	if (a.url && !a.url.startsWith('https://')) fail(where, 'url must be https');
	if (a.repo !== undefined && !REPO.test(a.repo)) {
		fail(
			where,
			`repo "${a.repo}" should be host/owner/name, like github.com/DataDog/documentation`
		);
	}

	for (const msg of checkProjects(a)) fail(where, msg);
	for (const p of a.projects ?? []) {
		if (!p?.url) continue;
		if (seenUrls.has(p.url)) fail(where, `${p.name}: url already used by another adopter`);
		seenUrls.set(p.url, i);
	}

	if (a.name) {
		if (seenNames.has(a.name))
			fail(where, `duplicate name (also at index ${seenNames.get(a.name)})`);
		seenNames.set(a.name, i);
	}
	if (a.url) {
		if (seenUrls.has(a.url)) fail(where, `duplicate url (also at index ${seenUrls.get(a.url)})`);
		seenUrls.set(a.url, i);
	}

	if (a.icon && !iconSlugs.has(a.icon)) {
		fail(where, `icon "${a.icon}" is not a Simple Icons slug — see simpleicons.org`);
	}
	if (a.icon && a.github) {
		fail(where, 'set either "icon" or "github", not both');
	}
	if (!a.icon && !a.github && !a.avatar) {
		notes.push(`${where}: no icon, github, or avatar — will render a monogram`);
	}
	if (a.logo && !existsSync(join(LOGO_DIR, a.logo.replace('/users/', '')))) {
		fail(where, `logo file not found: static${a.logo}`);
	}
}

// Each team has a profile at /adopters/<slug>; two names folding to the same
// slug would put two teams at one URL. Mirrors src/lib/data/adopter-slug.ts.
const slugOf = (name) =>
	name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
const seenSlugs = new Map();
for (const a of adopters) {
	if (!a.name) continue;
	const slug = slugOf(a.name);
	if (!slug) fail(a.name, 'name has no letters or digits to build a profile URL from');
	else if (seenSlugs.has(slug))
		fail(a.name, `profile URL /adopters/${slug} is already taken by "${seenSlugs.get(slug)}"`);
	else seenSlugs.set(slug, a.name);
}

// ----------------------------------------------------------------- sectors

/*
	The directory's overview names teams by hand in src/lib/data/sectors.ts.
	A name that drifts from adopters.json drops out of the page without a
	trace, so it is checked here: the sector list must match CATEGORIES
	exactly.
*/
const SECTORS = 'src/lib/data/sectors.ts';
const sectorsSrc = readFileSync(SECTORS, 'utf8');

const sectorNames = Array.from(sectorsSrc.matchAll(/^\t\tname: '([^']+)'/gm), (m) => m[1]);
if (sectorNames.join('|') !== CATEGORIES.join('|')) {
	fail(SECTORS, `sector names differ from CATEGORIES: ${sectorNames.join(', ')}`);
}

// ------------------------------------------------------------------- media

/*
	A library entry a listed team wrote names it in `adopter`, which links the
	card to the team's profile and lists the entry there. A name that isn't in
	the directory would link to a page that doesn't exist.
*/
const MEDIA = 'src/lib/data/media.json';
for (const [i, m] of read(MEDIA).entries()) {
	if (m.adopter !== undefined && !seenNames.has(m.adopter)) {
		fail(`media[${i}] ${m.title ?? '(untitled)'}`, `adopter "${m.adopter}" is not in ${ADOPTERS}`);
	}
}

// ----------------------------------------------------------------- stories

/*
	The figures on the landing page's adopter band. Each names an adopter,
	carries one number read from that team's own page, and links to it, so a
	reader can check the figure where it was said.
*/
const stories = read(STORIES);
for (const [i, st] of stories.entries()) {
	const where = `stories[${i}] ${st.name ?? '(unnamed)'}`;
	for (const field of STORY_FIELDS) {
		if (typeof st[field] !== 'string' || !st[field].trim()) fail(where, `missing "${field}"`);
	}
	for (const key of Object.keys(st)) {
		if (!STORY_FIELDS.includes(key)) fail(where, `unknown field "${key}"`);
	}
	if (st.name && !seenNames.has(st.name)) fail(where, `"${st.name}" is not in ${ADOPTERS}`);
	if (st.figure && !/^[0-9][0-9,.]*\+?$/.test(st.figure)) {
		fail(where, `figure "${st.figure}" should be a number, like 20,000 or 200+`);
	}
	if (st.detail && !/[.!?]$/.test(st.detail.trim())) {
		fail(where, 'detail should be a complete sentence ending in punctuation');
	}
	if (st.url && !st.url.startsWith('https://')) fail(where, 'url must be https');
}

// ------------------------------------------------------------------- press

const press = read(PRESS);
const seenPressUrls = new Map();

for (const [i, p] of press.entries()) {
	const where = `press[${i}] ${p.title ?? '(untitled)'}`;

	for (const field of ['type', 'title', 'outlet', 'url']) {
		if (typeof p[field] !== 'string' || !p[field].trim()) fail(where, `missing "${field}"`);
	}
	for (const key of Object.keys(p)) {
		if (!PRESS_FIELDS.includes(key)) fail(where, `unknown field "${key}"`);
	}
	if (p.type && !PRESS_TYPES.includes(p.type)) {
		fail(where, `type "${p.type}" is not one of: ${PRESS_TYPES.join(', ')}`);
	}
	if (p.year !== undefined && !Number.isInteger(p.year)) fail(where, 'year must be an integer');
	if (p.url && !p.url.startsWith('https://')) fail(where, 'url must be https');
	if (p.url) {
		if (seenPressUrls.has(p.url))
			fail(where, `duplicate url (also at index ${seenPressUrls.get(p.url)})`);
		seenPressUrls.set(p.url, i);
	}
	if (p.url && seenUrls.has(p.url)) {
		fail(where, `url already used by adopter "${adopters[seenUrls.get(p.url)].name}"`);
	}
}

// ------------------------------------------------------------------ events

const events = read(EVENTS);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const today = new Date().toISOString().slice(0, 10);

for (const [i, e] of events.entries()) {
	const where = `events[${i}] ${e.title ?? '(untitled)'}`;

	for (const field of ['title', 'host', 'date', 'location', 'url']) {
		if (typeof e[field] !== 'string' || !e[field].trim()) fail(where, `missing "${field}"`);
	}
	for (const key of Object.keys(e)) {
		if (!EVENT_FIELDS.includes(key)) fail(where, `unknown field "${key}"`);
	}
	for (const field of ['date', 'endDate']) {
		if (e[field] !== undefined && !ISO_DATE.test(e[field])) {
			fail(where, `"${field}" must be YYYY-MM-DD`);
		}
	}
	if (e.endDate && e.date && e.endDate < e.date) fail(where, 'endDate is before date');
	if (e.url && !e.url.startsWith('https://')) fail(where, 'url must be https');
	// Past events aren't an error — the section drops them — but say so.
	if (e.date && (e.endDate ?? e.date) < today) {
		notes.push(`${where}: already finished, so it won't render`);
	}
}

// ---------------------------------------------------------- avatar syncing

let wrote = 0;
if (SYNC) {
	mkdirSync(AVATAR_DIR, { recursive: true });
	for (const a of adopters) {
		if (!a.github) continue;
		const dest = join(AVATAR_DIR, `${a.github}.png`);
		if (!existsSync(dest)) {
			const res = await fetch(`https://github.com/${a.github}.png?size=128`);
			if (!res.ok) {
				fail(a.name, `github org "${a.github}" -> ${res.status}`);
				continue;
			}
			writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
			console.log(`  fetched ${dest}`);
		}
		if (a.avatar !== `/users/avatars/${a.github}.png`) {
			a.avatar = `/users/avatars/${a.github}.png`;
			wrote++;
		}
	}
	if (wrote) {
		writeFileSync(ADOPTERS, JSON.stringify(adopters, null, '\t') + '\n');
		console.log(`  updated ${wrote} avatar path(s) in ${ADOPTERS}`);
	}
} else {
	for (const a of adopters) {
		if (a.github && !existsSync(join(AVATAR_DIR, `${a.github}.png`))) {
			notes.push(`${a.name}: avatar for "${a.github}" is fetched once this is merged`);
		}
	}
}

// ------------------------------------------------------------------ report

for (const n of notes) console.log(`note  ${n}`);
if (errors.length) {
	console.error(`\n${errors.length} problem(s):`);
	for (const e of errors) console.error(`  ✗ ${e}`);
	process.exit(1);
}
console.log(
	`\n✓ ${adopters.length} adopters, ${stories.length} stories, ${press.length} press entries, ${events.length} events — all valid`
);
