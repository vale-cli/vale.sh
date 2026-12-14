<script lang="ts">
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import type { ExplorerBand } from '$lib/types/explorer-band';
	import Section from './Section.svelte';

	/*
		The style guide explorer, promoted from a line under the hero's cards
		to a section. It follows the configs: those are what teams run, and
		this is what their guides say.

		Every number and the disagreement shown are computed from the
		explorer's own data at build time, so the section can't drift from
		the pages it links to.
	*/
	let { explorer }: { explorer: ExplorerBand } = $props();

	const fmt = (n: number) => n.toLocaleString('en-US');
	const figures = $derived([
		{ value: fmt(explorer.guides), label: 'guides' },
		{ value: fmt(explorer.rules), label: 'rules' },
		{ value: fmt(explorer.terms), label: 'distinct terms' }
	]);
</script>

<Section
	editorial
	layout="stack"
	id="style-guides"
	eyebrow="Style guide explorer"
	accent
	title="{explorer.guides} open style guides, side by side."
	lede="What Google, Microsoft, GitLab, Red Hat, GOV.UK, and others tell their writers to do, read out of the rules each one publishes."
>
	<div class="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
		<!-- One real disagreement, drawn as the two edits it comes to. -->
		<a
			href="/guides/disagreements"
			class="group flex flex-col rounded-xl border border-border bg-card p-6 transition-colors hover:border-lime-500/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 sm:p-8"
		>
			<span class="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
				Where they disagree
			</span>
			<span class="mt-6 grid grow gap-6 sm:grid-cols-2">
				{#each explorer.split as side, i (side.write)}
					<span class="flex flex-col {i ? 'sm:border-l sm:border-border sm:pl-6' : ''}">
						<span class="text-sm text-muted-foreground">
							{side.guides.length}
							{side.guides.length === 1 ? 'guide says' : 'guides say'} write
						</span>
						<!-- Marked as a copy editor would: the other side's word struck,
						     this side's set in its place. -->
						<span class="mt-3 font-mono text-sm text-muted-foreground" aria-hidden="true">
							<span class="line-through decoration-red-500/70 decoration-2"
								>{explorer.split[1 - i].write}</span
							>
						</span>
						<span
							class="text-3xl font-medium tracking-tight text-foreground underline decoration-wavy decoration-1 underline-offset-8 {i
								? 'decoration-amber-500'
								: 'decoration-lime-500'}"
						>
							{side.write}
						</span>
						<span class="mt-5 text-sm leading-6 text-muted-foreground">
							{side.guides.join(', ')}
						</span>
					</span>
				{/each}
			</span>
			<span
				class="mt-8 inline-flex items-center gap-1 text-sm font-medium text-lime-600 dark:text-lime-400"
			>
				{explorer.opposed} word pairs preferred in opposite directions
				<ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
			</span>
		</a>

		<div class="flex flex-col rounded-xl border border-border bg-card p-6 sm:p-8">
			<dl class="grid grid-cols-3 gap-4">
				{#each figures as f (f.label)}
					<div class="flex flex-col-reverse">
						<dt class="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
							{f.label}
						</dt>
						<dd class="text-3xl font-semibold tabular-nums tracking-tight text-foreground">
							{f.value}
						</dd>
					</div>
				{/each}
			</dl>
			<p class="mt-6 grow text-sm leading-6 text-muted-foreground">
				Browse a guide by topic, or look up a word and see what each guide says about it.
			</p>
			<div class="mt-6 flex flex-wrap gap-3">
				<a
					href="/guides"
					class="group inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
				>
					Open the explorer
					<ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
				</a>
				<a
					href="/guides/terms"
					class="inline-flex items-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
				>
					Look up a word
				</a>
			</div>
		</div>
	</div>
</Section>
