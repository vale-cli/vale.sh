<script lang="ts">
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import type { ExplorerBand } from '$lib/types/explorer-band';
	import Section from './Section.svelte';

	/*
		The two places a team's rules come from: a published guide, in the
		style guide explorer, and its own writing, in the voice builder.

		The disagreement and the ranges shown are computed at build time from
		the data the two pages use, so the section can't drift from them.
	*/
	let {
		explorer,
		voice
	}: {
		explorer: ExplorerBand;
		/** What the voice builder measures in its sample; absent in a build without the engine. */
		voice?: { pieces: number; ranges: { label: string; range: string }[] };
	} = $props();

	const card = 'flex flex-col rounded-xl border border-border bg-card p-6';
	const link =
		'group inline-flex items-center gap-1 font-medium text-lime-600 underline-offset-4 hover:underline dark:text-lime-400';
</script>

<Section
	editorial
	id="style-guides"
	title="Where your rules come from"
	lede="Start with a style guide that someone else published, or with your own writing."
>
	<div class="grid gap-4 {voice ? 'md:grid-cols-2' : ''}">
		<div class={card}>
			<h3 class="text-lg font-semibold">Style guide explorer</h3>
			<p class="mt-1 text-sm leading-6 text-muted-foreground">
				Look up a word and see what each of {explorer.guides} open guides says about it.
			</p>
			<!-- One real disagreement: each side's wording, and who writes it. -->
			<dl class="my-5 grid grow content-start gap-3 border-y border-border py-4 text-sm">
				{#each explorer.split as side (side.write)}
					<div class="grid grid-cols-[5rem_minmax(0,1fr)] items-baseline gap-3">
						<dt class="text-base font-medium">{side.write}</dt>
						<dd class="text-muted-foreground">{side.guides.join(', ')}</dd>
					</div>
				{/each}
			</dl>
			<div class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
				<a href="/guides" class={link}
					>Open the explorer <ArrowRight
						class="h-4 w-4 transition-transform group-hover:translate-x-0.5"
						aria-hidden="true"
					/></a
				>
				<a
					href="/guides/disagreements"
					class="text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
					>See where they disagree</a
				>
			</div>
		</div>

		{#if voice}
			<div class={card}>
				<h3 class="text-lg font-semibold">Voice builder</h3>
				<p class="mt-1 text-sm leading-6 text-muted-foreground">
					Add three or more pieces you wrote, and Vale writes the rules that hold a new draft to
					them.
				</p>
				<dl class="my-5 grid grow content-start gap-3 border-y border-border py-4 text-sm">
					{#each voice.ranges as r (r.label)}
						<div class="flex items-baseline justify-between gap-3">
							<dt>{r.label}</dt>
							<dd class="tabular-nums text-muted-foreground">{r.range}</dd>
						</div>
					{/each}
				</dl>
				<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm">
					<a href="/tools/voice-builder" class={link}
						>Build your voice <ArrowRight
							class="h-4 w-4 transition-transform group-hover:translate-x-0.5"
							aria-hidden="true"
						/></a
					>
					<span class="text-muted-foreground">Measured in {voice.pieces} sample posts</span>
				</div>
			</div>
		{/if}
	</div>
</Section>
