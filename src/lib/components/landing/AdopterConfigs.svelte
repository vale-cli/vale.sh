<script lang="ts">
	import type { AdopterBand } from '$lib/types/adopter-band';
	import BrandIcon from './BrandIcon.svelte';
	import Section from './Section.svelte';
	import InlineCode from '$lib/components/features/InlineCode.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import { quotes } from '$lib/data/quotes';

	// The band is chosen in $lib/server/adopter-band, at build time, so the
	// page's script carries these entries and not the whole adopter list.
	let { band, editorial = false }: { band: AdopterBand; editorial?: boolean } = $props();
</script>

{#snippet configsLede()}
	Every team here publishes something you can open — the <InlineCode>.vale.ini</InlineCode> they run,
	or the page they wrote about running it. Hover a mark for where.
{/snippet}

<Section
	{editorial}
	eyebrow={editorial ? 'Used in production' : undefined}
	accent={editorial}
	id="configs"
	title="Read their configs"
	lede={configsLede}
>
	<!--
		Four stories with a figure each, then twelve marks in one color on a
		ruled grid, so the wall reads as one object. The mark's tooltip is the
		receipt:
		the repository and path, or the host, plus the team's own line. Nothing
		scrolls; these are links and a moving row makes them a moving target.
	-->
	<ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
		{#each band.stories as story (story.name)}
			<li>
				<a
					href={story.url}
					target="_blank"
					rel="noreferrer"
					class="group flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-lime-500/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
				>
					<span class="flex items-center gap-2.5">
						<BrandIcon name={story.name} slug={story.icon} avatar={story.avatar} size="h-6 w-6" />
						<span class="text-sm font-medium text-foreground">{story.name}</span>
					</span>
					<span class="mt-5 text-4xl font-semibold tracking-tight text-foreground"
						>{story.figure}</span
					>
					<span class="mt-1 text-sm font-medium text-foreground">{story.label}</span>
					<span class="mt-2 grow text-sm leading-6 text-muted-foreground">{story.detail}</span>
					<span
						class="mt-4 inline-flex items-center gap-1 text-sm font-medium text-lime-600 dark:text-lime-400"
					>
						Read the source
						<ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
					</span>
				</a>
			</li>
		{/each}
	</ul>

	<Tooltip.Provider delayDuration={150}>
		<ul
			class="mt-12 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4 lg:grid-cols-6"
		>
			{#each band.marks as mark (mark.name)}
				<li class="bg-background">
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<a
									{...props}
									href={mark.url}
									target="_blank"
									rel="noreferrer"
									class="mark group flex h-full flex-col items-center gap-3 px-2 py-6 text-center text-foreground/75 transition-colors hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime-500"
								>
									<BrandIcon
										name={mark.name}
										slug={mark.slug}
										avatar={mark.avatar}
										mono
										size="h-9 w-9"
									/>
									<span class="text-xs font-medium tracking-tight text-muted-foreground"
										>{mark.name}</span
									>
								</a>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content side="top" class="max-w-xs text-pretty">
							<span class="block font-mono text-[11px] opacity-80">{mark.receipt}</span>
							<span class="mt-1 block">{mark.context}</span>
						</Tooltip.Content>
					</Tooltip.Root>
				</li>
			{/each}
		</ul>
	</Tooltip.Provider>

	<!-- What the teams wrote, each quote linked to the post it was taken from. -->
	<ul class="mt-12 grid gap-x-12 gap-y-8 md:grid-cols-2">
		{#each quotes as quote (quote.url)}
			<li>
				<figure>
					<blockquote class="text-pretty text-base leading-7 text-foreground">
						“{quote.text}”
					</blockquote>
					<figcaption class="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
						<BrandIcon
							name={quote.org}
							slug={quote.mark.slug}
							avatar={quote.mark.avatar}
							size="h-5 w-5"
						/>
						<a
							href={quote.url}
							target="_blank"
							rel="noreferrer"
							class="underline decoration-border underline-offset-4 hover:text-foreground"
							>{quote.by}, {quote.org}</a
						>
					</figcaption>
				</figure>
			</li>
		{/each}
	</ul>

	<div class="mt-10 flex flex-wrap gap-3 {editorial ? 'justify-start' : 'justify-center'}">
		<a
			href="/adopters"
			class="group inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
		>
			Browse all {band.total}
			<ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
		</a>
		<a
			href="/library"
			class="group inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
		>
			More in the media library
			<ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
		</a>
	</div>
</Section>

<style>
	/* An avatar is a picture, not a glyph: gray it to match the wall, and
	   give it its color back on hover. */
	.mark :global(img) {
		filter: grayscale(1);
		opacity: 0.8;
		transition:
			filter 0.2s,
			opacity 0.2s;
	}
	.mark:hover :global(img),
	.mark:focus-visible :global(img) {
		filter: none;
		opacity: 1;
	}
</style>
