<script lang="ts">
	// The site's lint, live: the Site style, which is all .vale.ini holds the
	// site's pages to, run in the browser on a sentence the reader picks or
	// types. The samples are the site's own copy, from 2022 and from 2026, with
	// the rewrite of each 2026 one.
	import { createDetector } from '$lib/tools/aitells';
	import { siteRules } from '$lib/tools/site-voice';

	import Figure from './Figure.svelte';

	let { caption }: { caption?: string } = $props();

	type Sample = { label: string; year: 2022 | 2026; text: string; rewrite?: string };

	const samples: Sample[] = [
		{
			label: 'Vale CMS',
			year: 2026,
			text: 'Every script is fingerprinted before it ships, so anything injected later simply will not run — and if it somehow did, it could not send your data anywhere we have not listed by name.',
			rewrite:
				"Our scripts are fingerprinted before release. The browser blocks any script added later, and if one somehow ran, it couldn't send your data anywhere we haven't listed by name."
		},
		{
			label: 'Adopters',
			year: 2026,
			text: "Pick a sector or a chip, or search, to open the cards: each one carries the team's context and links to the files in its repo.",
			rewrite:
				"Pick a sector or a chip, or search, to open the cards. Each one gives the team's context and links to the files in its repo."
		},
		{
			label: 'FAQ',
			year: 2026,
			text: 'No, and that is deliberate. Vale is MIT licensed and always will be — the CLI, the engine, the styles.',
			rewrite:
				"No, and that's deliberate. Vale is MIT licensed and always will be, from the CLI to the styles."
		},
		{
			label: 'Scoping',
			year: 2022,
			text: 'Vale is "syntax aware," which means that it\'s capable of both applying rules to and ignoring certain sections of text.'
		},
		{
			label: 'Styles',
			year: 2022,
			text: 'Vale has a powerful extension system that doesn\'t require knowledge of any programming language. Instead, it uses collections of individual YAML files (or "rules") to enforce particular writing constructs.'
		}
	];

	let active = $state(samples[0]);
	let rewritten = $state(false);
	let text = $state(samples[0].text);

	const pick = (sample: Sample) => {
		active = sample;
		rewritten = false;
		text = sample.text;
	};

	const toggle = () => {
		rewritten = !rewritten;
		text = rewritten && active.rewrite ? active.rewrite : active.text;
	};

	const site = createDetector({ rules: siteRules });

	type Found = { from: number; to: number; rule: string; message: string };

	const found = $derived<Found[]>(site.scan(text).sort((a, b) => a.from - b.from));

	// The text cut at each finding, keeping the first of any two that overlap.
	const segments = $derived.by(() => {
		const out: { text: string; marked?: boolean }[] = [];
		let at = 0;
		for (const f of found) {
			if (f.from < at) continue;
			out.push({ text: text.slice(at, f.from) });
			out.push({ text: text.slice(f.from, f.to), marked: true });
			at = f.to;
		}
		out.push({ text: text.slice(at) });
		return out;
	});

	const mark = 'bg-amber-500/15 text-amber-800 decoration-amber-500 dark:text-amber-300';
	const badge = 'text-amber-700 dark:text-amber-400';
</script>

<Figure {caption}>
	<div class="flex flex-wrap gap-2">
		{#each samples as sample (sample.label)}
			<button
				type="button"
				onclick={() => pick(sample)}
				class="rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors {active ===
				sample
					? 'border-lime-500 bg-lime-500/10 text-foreground'
					: 'border-border text-muted-foreground hover:border-lime-500/40'}"
			>
				<span class="font-mono text-xs text-muted-foreground">{sample.year}</span>
				{sample.label}
			</button>
		{/each}
	</div>

	<div class="mt-4 rounded-xl border border-border bg-card">
		<p class="min-h-24 whitespace-pre-wrap p-4 text-[15px] leading-relaxed" aria-live="polite">
			{#each segments as segment, i (i)}
				{#if segment.marked}<mark
						class="rounded px-0.5 underline decoration-2 underline-offset-4 {mark}"
						>{segment.text}</mark
					>{:else}{segment.text}{/if}
			{/each}
		</p>
		<label class="block border-t border-border">
			<span class="sr-only">Text to check</span>
			<textarea
				bind:value={text}
				rows="3"
				class="block w-full resize-y rounded-b-xl bg-transparent p-4 font-mono text-xs leading-relaxed text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
			></textarea>
		</label>
	</div>

	<div class="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
		<p class="text-muted-foreground">
			<span class="font-mono {badge}">Site</span>
			{found.length}
			{found.length === 1 ? 'alert' : 'alerts'}
		</p>
		{#if active.rewrite}
			<button
				type="button"
				onclick={toggle}
				class="rounded-lg border border-border px-3 py-1.5 font-medium text-foreground transition-colors hover:border-lime-500/40 hover:bg-muted/40"
			>
				{rewritten ? 'Show the 2026 draft' : 'Show the rewrite'}
			</button>
		{/if}
	</div>

	{#if found.length}
		<ul class="mt-3 space-y-1 rounded-xl border border-border bg-card p-1.5">
			{#each found as f (f.rule + f.from)}
				<li class="flex gap-2 rounded-lg px-2 py-1.5 text-xs leading-relaxed">
					<span class="shrink-0 font-mono text-[11px] {badge}">Site.{f.rule}</span>
					<span class="text-muted-foreground">{f.message}</span>
				</li>
			{/each}
		</ul>
	{/if}
</Figure>
