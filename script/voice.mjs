#!/usr/bin/env node
/**
 * Copies the voice builder's habit rules into src/lib/tools/voice/ from the
 * Vale plugin's `voice` skill (skills/voice/styles/Voice/ in
 * vale-cli/agent-tools), at the commit in script/agent-tools-ref.mjs, with the
 * skill's habits.json: each rule's label, example, and opposite.
 *
 *   node script/voice.mjs                  (or `make voice`)
 *   AGENT_TOOLS=../agent-tools node script/voice.mjs
 *
 * AGENT_TOOLS reads a local checkout instead, for a change not yet pushed.
 * The rules are edited there, never here: source.json records each file's
 * hash, and tests/tools/voice.test.mjs fails on a copy that differs from it.
 */

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { strFromU8, unzipSync } from 'fflate';
import { AGENT_TOOLS_REF } from './agent-tools-ref.mjs';

const REPO = 'vale-cli/agent-tools';
const SKILL = 'skills/voice';
const DIR = `${SKILL}/styles/Voice`;
// What each rule looks for, in a reader's words, and its opposite.
const HABITS = 'habits.json';
const OUT = 'src/lib/tools/voice';
const LOCAL = process.env.AGENT_TOOLS;

/** The rules, by file name, and the skill's habits.json beside them. */
async function rules() {
	if (LOCAL) {
		const dir = join(LOCAL, DIR);
		return {
			...Object.fromEntries(
				readdirSync(dir)
					.filter((f) => f.endsWith('.yml'))
					.map((f) => [f, readFileSync(join(dir, f), 'utf8')])
			),
			[HABITS]: readFileSync(join(LOCAL, SKILL, HABITS), 'utf8')
		};
	}
	const url = `https://github.com/${REPO}/archive/${AGENT_TOOLS_REF}.zip`;
	const res = await fetch(url);
	if (!res.ok) throw new Error(`${res.status} fetching ${url}`);
	const files = unzipSync(new Uint8Array(await res.arrayBuffer()));
	const out = {};
	for (const [path, bytes] of Object.entries(files)) {
		// The archive puts everything under agent-tools-<ref>/.
		const m = path.match(new RegExp(`^[^/]+/${DIR}/([^/]+\\.yml)$`));
		if (m) out[m[1]] = strFromU8(bytes);
		if (path.endsWith(`/${SKILL}/${HABITS}`)) out[HABITS] = strFromU8(bytes);
	}
	return out;
}

const found = await rules();
if (!Object.keys(found).some((f) => f.endsWith('.yml'))) throw new Error(`no rules under ${DIR}`);
if (!found[HABITS]) throw new Error(`no ${SKILL}/${HABITS}`);

for (const f of readdirSync(OUT).filter((f) => f.endsWith('.yml') || f === HABITS)) {
	rmSync(join(OUT, f));
}
const hashes = {};
for (const [name, text] of Object.entries(found).sort()) {
	writeFileSync(join(OUT, name), text);
	hashes[name] = createHash('sha256').update(text).digest('hex');
}
writeFileSync(
	join(OUT, 'source.json'),
	JSON.stringify({ repo: REPO, path: DIR, ref: AGENT_TOOLS_REF, files: hashes }, null, '\t') + '\n'
);
console.log(`  voice        ${Object.keys(found).length - 1} rules from ${LOCAL ?? REPO}`);
