<script lang="ts">
	import adopters from '$lib/data/adopters.json';
	import { sectors, sectorSlug } from '$lib/data/sectors';
	import { slugOf } from '$lib/data/adopter-slug';
	import { rankExamples } from '$lib/data/usage';
	import BrandIcon from '$lib/components/landing/BrandIcon.svelte';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';

	type Adopter = { name: string; category: string; icon?: string; avatar?: string };

	let { studied = {}, limit = 5 }: { studied?: Record<string, string>; limit?: number } = $props();

	// The directory's ranking, so a tile leads with the same teams its page does.
	const ranked = $derived(rankExamples(adopters as Adopter[], studied));
	const tiles = $derived(
		sectors.map((s) => {
			const members = ranked.filter((a) => a.category === s.name);
			return {
				...s,
				slug: sectorSlug(s.name),
				count: members.length,
				top: members.slice(0, limit)
			};
		})
	);
</script>

<!-- A tile per sector: the title opens the sector's page, each mark its team's. -->
<ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
	{#each tiles as tile (tile.name)}
		{@const Icon = tile.icon}
		<li
			id="sector-{tile.slug}"
			class="flex scroll-mt-28 flex-col rounded-xl border border-border bg-card p-5 transition-colors {tile
				.theme.hover}"
		>
			<a
				href="/adopters/sector/{tile.slug}"
				class="group flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
			>
				<span
					class="flex h-8 w-8 shrink-0 items-center justify-center rounded-md ring-1 ring-border {tile
						.theme.box}"
				>
					<Icon class="h-4 w-4" />
				</span>
				<h3 class="font-semibold tracking-tight text-foreground">{tile.name}</h3>
				<span class="font-mono text-xs text-muted-foreground">{tile.count}</span>
				<ArrowRight
					class="ml-auto h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
				/>
			</a>
			<p class="mt-3 grow text-sm leading-6 text-muted-foreground">{tile.blurb}</p>
			<ul class="mt-4 flex gap-1" aria-label="Teams in {tile.name}">
				{#each tile.top as team (team.name)}
					<li>
						<a
							href="/adopters/{slugOf(team.name)}"
							title={team.name}
							aria-label={team.name}
							class="flex h-11 w-11 items-center justify-center rounded-md transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
						>
							<BrandIcon name={team.name} slug={team.icon} avatar={team.avatar} size="h-7 w-7" />
						</a>
					</li>
				{/each}
			</ul>
		</li>
	{/each}
</ul>
