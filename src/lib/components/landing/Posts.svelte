<script lang="ts">
	import { posts } from '$lib/data/x-posts';
	import Section from './Section.svelte';

	/*
		Posts from people who write with Vale, after the teams' own posts in
		Quotes. Each card is the post itself: a monogram rather than a photo,
		the words as they were posted, and a link to the original. The cards
		fall into columns by height, so short posts and long ones sit together
		without gaps.
	*/
	const initials = (name: string) =>
		name
			.split(/\s+/)
			.map((w) => w[0])
			.join('')
			.slice(0, 2)
			.toUpperCase();

	// The post's date as X shows it, e.g. "Aug 11, 2026".
	const when = (date: string) =>
		new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			year: 'numeric',
			timeZone: 'UTC'
		});

	// X's mark, from Simple Icons.
	const xMark =
		'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z';

	// *word* is how X users write emphasis; show it as emphasis.
	const parts = (text: string) => text.split(/(\*[^*]+\*)/).filter(Boolean);
</script>

<Section
	editorial
	layout="stack"
	id="posts"
	title="What people say."
	lede="Posts from writers and engineers who run it, word for word."
>
	<ul class="columns-1 gap-4 sm:columns-2 lg:columns-3">
		{#each posts as v (v.url)}
			<li class="mb-4 break-inside-avoid">
				<a
					href={v.url}
					target="_blank"
					rel="noreferrer"
					class="group block rounded-xl border border-border bg-card p-5 transition-colors duration-200 hover:border-lime-500/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
				>
					<span class="flex items-start gap-3">
						<span
							aria-hidden="true"
							class="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted font-mono text-xs font-semibold text-muted-foreground"
							>{initials(v.name)}</span
						>
						<span class="min-w-0 grow">
							<span class="block truncate text-sm font-semibold text-foreground">{v.name}</span>
							<span class="block truncate text-xs text-muted-foreground"
								>{v.role ?? `@${v.handle}`}</span
							>
						</span>
						<svg
							viewBox="0 0 24 24"
							class="h-3.5 w-3.5 shrink-0 fill-muted-foreground/70 transition-colors group-hover:fill-foreground"
							role="img"
							aria-label="Posted on X"><path d={xMark} /></svg
						>
					</span>
					<blockquote class="mt-4 text-pretty text-[15px] leading-7 text-foreground">
						{#each parts(v.text) as p, i (i)}{#if p.startsWith('*') && p.endsWith('*')}<em
									>{p.slice(1, -1)}</em
								>{:else}{p}{/if}{/each}
					</blockquote>
					<span
						class="mt-4 flex items-center justify-between gap-3 border-t border-border/60 pt-3 text-xs text-muted-foreground"
					>
						<span>Post on X · @{v.handle} · {when(v.date)}</span>
						<span class="transition-colors group-hover:text-foreground">View post ↗</span>
					</span>
				</a>
			</li>
		{/each}
	</ul>
</Section>
