<script lang="ts">
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import { fields } from '$lib/data/fields';
	import Section from './Section.svelte';

	/*
		One card per kind of writing, each opening its guide: the packages, a
		starting config checked against Vale, and the teams who run it. The
		entries live in $lib/data/fields, which the guides read too.

		These sat inside the hero. They are a way in, not part of the pitch,
		so they have a section of their own under it.
	*/
</script>

<Section
	editorial
	id="guides"
	eyebrow="Start here"
	title="Find the guide for what you write."
	lede="Each guide has the packages to install, a starting config, and the teams who already run it."
>
	<ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
		{#each fields as f (f.id)}
			<li>
				<a
					href="/for/{f.id}"
					class="group flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-lime-500/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
				>
					<span
						class="flex size-10 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary"
					>
						<f.icon class="size-[18px]" aria-hidden="true" />
					</span>
					<span class="mt-5 text-lg font-medium tracking-tight text-foreground">{f.label}</span>
					<span class="mt-1.5 grow text-sm leading-6 text-muted-foreground">{f.summary}</span>
					<span
						class="mt-4 inline-flex items-center gap-1 text-sm font-medium text-lime-600 dark:text-lime-400"
					>
						Read the guide
						<ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
					</span>
				</a>
			</li>
		{/each}
	</ul>
</Section>
