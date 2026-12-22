import terminal from '$lib/data/terminal.json';
import { highlight, highlightAll } from '$lib/server/highlight';
import { getStats } from '$lib/server/stats';
import { engineStaged } from '$lib/server/engine';
import { adopterBand } from '$lib/server/adopter-band';
import { guides, splits, totals } from '$lib/server/guides';
import type { ExplorerBand } from '$lib/types/explorer-band';
import type { PageServerLoad } from './$types';

/**
 * The style guide explorer's section: its totals, and the disagreement the
 * most guides take a side on, as the wording each side asks for.
 */
function explorerBand(): ExplorerBand {
	const all = splits();
	const name = Object.fromEntries(guides.map((g) => [g.id, g.name]));
	const sides = (s: (typeof all)[number]) => s.prefer.length + s.avoid.length;
	const widest = [...all].sort((a, b) => sides(b) - sides(a))[0];
	const names = (ids: string[]) => ids.map((id) => name[id] ?? id).sort();
	const t = totals();
	return {
		guides: t.guides,
		rules: t.rules,
		terms: t.distinct,
		opposed: all.reduce((n, s) => n + s.pairs.length, 0),
		// `prefer` writes the pair's second wording; `avoid` writes its first.
		split: widest
			? [
					{ write: widest.pairs[0].b, guides: names(widest.prefer) },
					{ write: widest.pairs[0].a, guides: names(widest.avoid) }
				]
			: []
	};
}

/** The hero demo's rules, highlighted: YAML, then its script, where it has one. */
async function demoRules(): Promise<Record<string, string>> {
	const md = terminal.formats.find((f) => f.id === 'md')!;
	const rules: Record<string, string> = terminal.rules;
	const out: Record<string, string> = {};
	for (const { Check } of md.alerts) {
		const [, yaml, script] = /^(.*?)(?:(?<=\nscript: \|)\n(.*))?$/s.exec(rules[Check].trimEnd())!;
		out[Check] = await highlight(yaml, 'yaml');
		if (script) out[Check] += await highlight(script, 'go');
	}
	return out;
}

// The page is prerendered, so this runs once per build.
export const load: PageServerLoad = async ({ fetch }) => {
	const [stats, snippets] = await Promise.all([
		getStats(fetch),
		highlightAll({
			config: {
				code: `StylesPath = styles
MinAlertLevel = suggestion
Packages = Microsoft

[*.md]
BasedOnStyles = Vale, Microsoft`,
				lang: 'ini'
			},
			rule: {
				code: `extends: substitution
message: "Use '%s' instead of '%s'."
level: warning
swap:
  utilize: use`,
				lang: 'yaml'
			}
		})
	]);
	return {
		stats,
		snippets,
		rules: await demoRules(),
		band: adopterBand(),
		explorer: explorerBand(),
		// The style audit runs on the browser engine.
		engine: engineStaged
	};
};
