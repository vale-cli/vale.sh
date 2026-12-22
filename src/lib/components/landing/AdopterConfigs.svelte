<script lang="ts">
	import type { AdopterBand } from '$lib/types/adopter-band';
	import BrandIcon from './BrandIcon.svelte';
	import Section from './Section.svelte';
	import * as Popover from '$lib/components/ui/popover';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import { quotes } from '$lib/data/quotes';

	// The band is chosen in $lib/server/adopter-band, at build time, so the
	// page's script carries these entries and not the whole adopter list.
	let { band, editorial = false }: { band: AdopterBand; editorial?: boolean } = $props();
</script>

<Section
	{editorial}
	id="configs"
	title="Used around the world"
	lede="Vale is trusted by thousands of writers, editors, and developers across the globe. Click on a logo below to learn more."
>
	<!--
		Twelve marks in their own colors, each on a light plate. The plates stay
		light in dark mode, since the wordmarks are dark and would vanish, but
		dimmed, so they don't glare. A click says how the team uses Vale and
		links to the evidence.
	-->
	<ul class="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
		{#each band.marks as mark (mark.name)}
			<li>
				<Popover.Root>
					<Popover.Trigger
						class="flex h-14 w-full items-center justify-center gap-1.5 rounded-lg bg-white px-2 text-zinc-900 ring-1 ring-black/[0.06] transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 motion-reduce:transition-none dark:bg-zinc-300 dark:ring-white/10 sm:gap-2 sm:px-4"
						aria-label="How {mark.name} uses Vale"
					>
						{#if mark.logo}
							<img
								src={mark.logo}
								alt=""
								class="h-6 w-full max-w-28 object-contain"
								loading="lazy"
							/>
						{:else}
							<BrandIcon
								name={mark.name}
								slug={mark.slug}
								avatar={mark.avatar}
								size="h-5 w-5 sm:h-6 sm:w-6"
								class="mix-blend-multiply"
							/>
							<span class="whitespace-nowrap text-xs font-semibold tracking-tight sm:text-sm"
								>{mark.name}</span
							>
						{/if}
					</Popover.Trigger>
					<Popover.Content class="w-72">
						<p class="text-sm font-semibold text-foreground">{mark.name}</p>
						<p class="mt-1 text-pretty text-sm text-muted-foreground">{mark.context}</p>
						<a
							href={mark.url}
							target="_blank"
							rel="noreferrer"
							class="mt-3 block break-words border-t border-border pt-3 font-mono text-xs text-lime-700 hover:underline dark:text-lime-400"
							>{mark.receipt}</a
						>
					</Popover.Content>
				</Popover.Root>
			</li>
		{/each}
	</ul>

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
			Browse all {band.total} teams
			<ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
		</a>
		<a
			href="/library"
			class="group inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
		>
			Learn more about how Vale is being used
			<ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
		</a>
	</div>
</Section>
