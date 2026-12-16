import { highlightAll } from '$lib/server/highlight';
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
			},
			// A shorter form of the first rule on /features/scripts, with its
			// script in a file of its own. Run on the same files, it reports the
			// same three alerts the section shows.
			scriptRule: {
				code: `extends: script
message: "'%s' is passive. Who does it?"
scope: sentence
script: Passive.tengo`,
				lang: 'yaml'
			},
			scriptCode: {
				code: `vale := import("vale")

// A form of "be", then a past participle.
be := {is: true, are: true, was: true, were: true, been: true}

matches := []
words := vale.tagged(scope)
for i := 1; i < len(words); i++ {
  prev := words[i-1]
  w := words[i]
  if w.tag == "VBN" && be[prev.text] {
    matches = append(matches, {begin: prev.begin, end: w.end})
  }
}`,
				lang: 'go'
			}
		})
	]);
	return {
		stats,
		snippets,
		band: adopterBand(),
		explorer: explorerBand(),
		// The style audit runs on the browser engine.
		engine: engineStaged
	};
};
