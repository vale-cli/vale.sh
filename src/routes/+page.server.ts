import terminal from '$lib/data/terminal.json';
import { highlight, highlightAll } from '$lib/server/highlight';
import { getStats } from '$lib/server/stats';
import { engineStaged } from '$lib/server/engine';
import { adopterBand } from '$lib/server/adopter-band';
import { guides, splits, totals } from '$lib/server/guides';
import { MEASURES, ranges } from '$lib/tools/voice';
import { example } from '$lib/tools/voice-example';
import type { ExplorerBand } from '$lib/types/explorer-band';
import type { PageServerLoad } from './$types';

/**
 * The style guide explorer's section: how many guides, and the disagreement the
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
		// `prefer` writes the pair's second wording; `avoid` writes its first.
		split: widest
			? [
					{ write: widest.pairs[0].b, guides: names(widest.prefer) },
					{ write: widest.pairs[0].a, guides: names(widest.avoid) }
				]
			: []
	};
}

/** What the voice builder measures in its sample, as the ranges it would write. */
function voiceBand() {
	const range = ranges(example.map((e) => e.reading));
	const shown = MEASURES.filter((m) => m.id === 'sentence' || m.id === 'paragraph');
	return {
		pieces: example.length,
		ranges: shown.map((m) => ({
			label: m.label,
			range: `${range[m.id].min.toFixed(1)} to ${range[m.id].max.toFixed(1)}`
		}))
	};
}

/** The hero demo's rules, highlighted: YAML, with its setup and script as code. */
async function demoRules(): Promise<Record<string, string>> {
	const md = terminal.formats.find((f) => f.id === 'md')!;
	const rules: Record<string, string> = terminal.rules;
	const out: Record<string, string> = {};
	for (const { Check } of md.alerts) {
		// The indented lines under `setup: |` or `script: |` are the code.
		const parts = rules[Check].trimEnd().split(
			/(?<=^(?:setup|script): \|)\n((?:(?: .*)?(?:\n|$))+)/m
		);
		out[Check] = '';
		for (const [i, part] of parts.entries()) {
			if (part) out[Check] += await highlight(part.trimEnd(), i % 2 ? 'go' : 'yaml');
		}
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
		// The voice builder's page needs the browser engine.
		voice: engineStaged ? voiceBand() : undefined
	};
};
