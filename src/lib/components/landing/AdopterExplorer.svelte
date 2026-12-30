<script lang="ts">
	import adopters from '$lib/data/adopters.json';
	import { sectors } from '$lib/data/sectors';
	import {
		usageGroups,
		usageOf,
		facetLabel,
		linksOf,
		proofLabel,
		rankExamples
	} from '$lib/data/usage';
	import { slugOf } from '$lib/data/adopter-slug';
	import { featuredFirst } from '$lib/data/featured';
	import BrandIcon from './BrandIcon.svelte';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import ArrowUpRight from 'lucide-svelte/icons/arrow-up-right';
	import Search from 'lucide-svelte/icons/search';
	import X from 'lucide-svelte/icons/x';
	import ChevronDown from 'lucide-svelte/icons/chevron-down';
	import Section from './Section.svelte';
	import { flip } from 'svelte/animate';
	import { fade } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';

	type Adopter = {
		name: string;
		category: string;
		context: string;
		url: string;
		logo?: string;
		icon?: string;
		avatar?: string;
	};

	/*
		The directory opens on the best-known teams, across every sector.
		A sector page fixes the category instead.
	*/
	let {
		activeCategory = $bindable('All'),
		facets = $bindable([]),
		studied = {},
		lock = false
	}: {
		/** Fix the directory to `activeCategory`: no sector chips, and the cards open. */
		lock?: boolean;
		activeCategory?: string;
		/** The "how it's used" chips that are on. Bindable, so the usage chart can set one. */
		facets?: string[];
		/** Adopter name -> post slug, for the teams with a case study. */
		studied?: Record<string, string>;
	} = $props();

	// Ranked once; every filter below keeps this order.
	const all = $derived(featuredFirst(rankExamples(adopters as Adopter[], studied)));

	let query = $state('');
	let input: HTMLInputElement | undefined = $state();

	/*
		The second axis: how a team uses Vale, from the data behind each entry
		rather than a hand-written tag. Facets combine with AND, so "Runs in CI"
		plus "Google style" means both, and each chip's count says how many of
		the teams already in view it would leave.
	*/
	const toggleFacet = (id: string) => {
		facets = facets.includes(id) ? facets.filter((f) => f !== id) : [...facets, id];
	};
	// One facet the data script does not know: whether a post reads the team's
	// setup end to end. It comes from the route, so it is tested here.
	const STUDIED = 'studied';
	const matchesFacets = (name: string, ids: string[]) => {
		const has = usageOf(name);
		return ids.every((id) => (id === STUDIED ? name in studied : has.has(id)));
	};
	const groups = $derived([
		{ name: 'Read', facets: [{ id: STUDIED, label: 'Case study' }] },
		...usageGroups
	]);

	// The order sectors.ts gives them, so the chips match the overview tiles.
	const categories = ['All', ...sectors.map((s) => s.name)];

	const countFor = (category: string) =>
		category === 'All' ? all.length : all.filter((a) => a.category === category).length;

	// Sector and search, before the facets: what the facet counts are taken over.
	const inView = $derived(
		all
			.filter((a) => activeCategory === 'All' || a.category === activeCategory)
			.filter((a) => {
				const q = query.trim().toLowerCase();
				if (!q) return true;
				return (
					a.name.toLowerCase().includes(q) ||
					a.context.toLowerCase().includes(q) ||
					a.category.toLowerCase().includes(q) ||
					Array.from(usageOf(a.name)).some((id) => facetLabel.get(id)?.toLowerCase().includes(q))
				);
			})
	);

	const results = $derived(inView.filter((a) => matchesFacets(a.name, facets)));

	// How many teams a chip would leave, given the other chips already on.
	const facetCount = (id: string) =>
		inView.filter((a) => matchesFacets(a.name, [...facets.filter((f) => f !== id), id])).length;

	// The practices a card can wear, most telling first. Each is a filter too.
	const TAGS = [
		'action',
		'gitlabci',
		'circleci',
		'buildkite',
		'precommit',
		'agents',
		'house',
		'vocab',
		'contributing',
		'google',
		'microsoft',
		'redhat',
		'mdx',
		'rst',
		'adoc'
	];
	// How it runs gets the accent; what it runs stays neutral.
	const ACCENTED = new Set(['action', 'gitlabci', 'circleci', 'buildkite', 'precommit', 'agents']);
	const tagsFor = (name: string) => {
		const has = usageOf(name);
		return TAGS.filter((id) => has.has(id))
			.slice(0, 5)
			.map((id) => ({ id, label: facetLabel.get(id) ?? id, accent: ACCENTED.has(id) }));
	};

	const PREVIEW = 24;
	let expanded = $state(false);
	const shown = $derived(lock || expanded ? results : results.slice(0, PREVIEW));

	// "/" focuses the search box, Escape clears it — same shortcut the docs search uses.
	function onKeydown(event: KeyboardEvent) {
		const target = event.target as HTMLElement | null;
		const typing =
			target instanceof HTMLInputElement ||
			target instanceof HTMLTextAreaElement ||
			target?.isContentEditable;

		if (event.key === '/' && !typing) {
			event.preventDefault();
			input?.focus();
		} else if (event.key === 'Escape' && target === input) {
			query = '';
		}
	}
</script>

<svelte:window on:keydown={onKeydown} />

{#snippet adopterLede()}
	Every entry links to a public <code class="rounded bg-muted px-1.5 py-0.5 text-base"
		>.vale.ini</code
	>, style package, or write-up. The best-known teams come first, then the ones with the most to
	copy, such as a case study, their own rules, a CI job that still runs, or instructions for AI
	agents.
{/snippet}

<Section
	id="adopters"
	eyebrow="Directory"
	title={lock ? `Every team in ${activeCategory}` : 'Find a setup to copy'}
	lede={adopterLede}
>
	<!-- Search -->
	<div class="relative mx-auto max-w-md">
		<Search
			class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
		/>
		<input
			bind:this={input}
			bind:value={query}
			type="search"
			placeholder="Search teams, tools, or use cases"
			aria-label="Search adopters"
			class="h-11 w-full rounded-lg border border-border bg-background pl-10 pr-16 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-lime-500/60 focus:ring-2 focus:ring-lime-500/20"
		/>
		{#if query}
			<button
				type="button"
				onclick={() => {
					query = '';
					input?.focus();
				}}
				aria-label="Clear search"
				class="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
			>
				<X class="h-4 w-4" />
			</button>
		{:else}
			<kbd
				class="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 select-none rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:block"
			>
				/
			</kbd>
		{/if}
	</div>

	<!-- Category filters; a locked directory has its one sector already. -->
	<div class="mt-6 {lock ? 'hidden' : 'flex'} flex-wrap items-center justify-center gap-2">
		{#each categories as category}
			<button
				type="button"
				onclick={() => (activeCategory = category)}
				aria-pressed={activeCategory === category}
				class="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 {activeCategory ===
				category
					? 'border-lime-500/50 bg-lime-500/10 font-medium text-foreground'
					: 'border-border text-muted-foreground hover:border-border hover:bg-muted/60 hover:text-foreground'}"
			>
				{category}
				<span class="text-xs text-muted-foreground">{countFor(category)}</span>
			</button>
		{/each}
	</div>

	<!--
		How it's used: one row per group, chips toggle and combine. A chip that
		would leave no teams is not shown at all, rather than shown greyed, and
		a group with nothing to offer goes with it -- a chip still on stays, so
		it can be turned off.
	-->
	<div class="mx-auto mt-5 flex max-w-3xl flex-col gap-2">
		{#each groups as group (group.name)}
			{@const visible = group.facets.filter((f) => facets.includes(f.id) || facetCount(f.id) > 0)}
			{#if visible.length}
				<div class="flex flex-wrap items-center justify-center gap-1.5">
					<span class="mr-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground"
						>{group.name}</span
					>
					{#each visible as facet (facet.id)}
						{@const on = facets.includes(facet.id)}
						{@const n = facetCount(facet.id)}
						<button
							type="button"
							onclick={() => toggleFacet(facet.id)}
							aria-pressed={on}
							class="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 {on
								? 'border-lime-500/50 bg-lime-500/10 font-medium text-foreground'
								: 'border-border text-muted-foreground hover:bg-muted/60 hover:text-foreground'}"
						>
							{facet.label}
							<span class="font-mono text-[10px] text-muted-foreground">{n}</span>
						</button>
					{/each}
				</div>
			{/if}
		{/each}
	</div>

	<p class="sr-only" aria-live="polite">
		{results.length}
		{results.length === 1 ? 'team matches' : 'teams match'}
	</p>

	<!-- Results -->
	{#if results.length}
		<ul class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each shown as user (user.name)}
				{@const links = linksOf(user.name)}
				{@const tags = tagsFor(user.name)}
				<li
					animate:flip={{ duration: 340, easing: cubicOut }}
					in:fade={{ duration: 160 }}
					out:fade={{ duration: 90 }}
				>
					<!--
						The title goes to the team's page, the tags filter the list, and
						the footer goes to the proof and the files worth copying.
					-->
					<div
						class="group flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-all duration-200 hover:border-lime-500/40 hover:shadow-md"
					>
						<a
							href="/adopters/{slugOf(user.name)}"
							class="flex items-start justify-between gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
						>
							<span class="flex items-center gap-2.5">
								<BrandIcon
									name={user.name}
									slug={user.icon}
									avatar={user.avatar}
									class="text-foreground/70 transition-colors group-hover:text-lime-600 dark:group-hover:text-lime-400"
								/>
								<span class="font-semibold tracking-tight text-foreground">{user.name}</span>
							</span>
							<ArrowRight
								class="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-lime-600 dark:group-hover:text-lime-400"
							/>
						</a>
						<p class="mt-2 grow text-sm leading-6 text-muted-foreground">{user.context}</p>
						{#if studied[user.name]}
							<a
								href="/blog/{studied[user.name]}"
								class="mt-3 inline-flex items-center gap-1 self-start text-sm font-medium text-lime-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 dark:text-lime-400"
							>
								Read how they use it
								<ArrowUpRight class="h-3.5 w-3.5" />
							</a>
						{/if}
						{#if tags.length}
							<ul class="mt-3 flex flex-wrap gap-1.5" aria-label="How {user.name} uses Vale">
								{#each tags as tag (tag.id)}
									<li>
										<button
											type="button"
											onclick={() => toggleFacet(tag.id)}
											aria-pressed={facets.includes(tag.id)}
											title="Filter by {tag.label}"
											class="rounded-md border px-1.5 py-0.5 text-xs transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 {tag.accent
												? 'border-lime-500/40 bg-lime-500/10 text-lime-700 dark:text-lime-300'
												: 'border-border bg-muted/60 text-muted-foreground'} {facets.includes(
												tag.id
											)
												? 'ring-1 ring-lime-500'
												: ''}"
										>
											{tag.label}
										</button>
									</li>
								{/each}
							</ul>
						{/if}
						<ul class="mt-3 flex flex-wrap gap-1.5" aria-label="Files to open">
							{#each [{ label: proofLabel(user.name), url: user.url }, ...links.filter((l) => l.url !== user.url)] as link (link.url)}
								<li>
									<a
										href={link.url}
										target="_blank"
										rel="noreferrer"
										class="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-lime-500/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
									>
										{link.label}
										<ArrowUpRight class="h-3 w-3" />
									</a>
								</li>
							{/each}
						</ul>
					</div>
				</li>
			{/each}
		</ul>
		{#if shown.length < results.length}
			<div class="mt-8 text-center">
				<button
					type="button"
					onclick={() => (expanded = true)}
					class="group inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
				>
					Show all {results.length} teams
					<ChevronDown class="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
				</button>
			</div>
		{/if}
	{:else}
		<div class="mt-10 rounded-xl border border-dashed border-border py-12 text-center">
			<p class="text-sm text-muted-foreground">
				No teams match{#if query}
					<span class="font-medium text-foreground">"{query}"</span>{:else}
					those filters{/if}.
			</p>
			<button
				type="button"
				onclick={() => {
					query = '';
					if (!lock) activeCategory = 'All';
					facets = [];
				}}
				class="mt-3 text-sm font-medium text-lime-600 hover:text-lime-600 dark:text-lime-400 dark:hover:text-lime-400"
			>
				Reset filters
			</button>
		</div>
	{/if}
</Section>
