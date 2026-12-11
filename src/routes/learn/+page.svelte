<script lang="ts">
	import { onMount } from 'svelte';
	import { MetaTags } from 'svelte-meta-tags';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import { progress } from '$lib/learn/progress.svelte';

	let { data } = $props();

	onMount(progress.load);

	const description =
		'A free, interactive course on Vale. Read a short explanation, answer a question, then edit a rule or a configuration and watch Vale run on it in your browser.';
</script>

<MetaTags
	title="Learn Vale"
	{description}
	canonical="https://vale.sh/learn"
	openGraph={{ url: 'https://vale.sh/learn', title: 'Learn Vale', description }}
/>

<div class="mx-auto max-w-4xl px-6 py-14 lg:px-8">
	<div class="mx-auto max-w-2xl text-center">
		<p class="text-base font-semibold text-lime-600 dark:text-lime-400">Learn Vale</p>
		<h1 class="mt-2 text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
			A course you take in the browser
		</h1>
		<p class="mx-auto mt-4 text-pretty text-lg leading-8 text-muted-foreground">
			Each chapter explains an idea, asks a few questions about it, and hands you a small project to
			fix. Vale runs on every edit, in your browser, and nothing is uploaded.
		</p>
	</div>

	<ol class="mt-12 space-y-4">
		{#each data.chapters as c, i (c.id)}
			{@const done = progress.count(c.solve)}
			<li>
				<a
					href="/learn/{c.id}"
					class="group flex items-start gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-lime-500/50 sm:p-6"
				>
					<span
						class="flex size-9 shrink-0 items-center justify-center rounded-full bg-lime-500/15 text-sm font-semibold tabular-nums text-lime-700 dark:text-lime-300"
						>{i + 1}</span
					>
					<span class="min-w-0 flex-1">
						<span class="block text-lg font-semibold tracking-tight">{c.title}</span>
						<span class="mt-1 block text-sm text-muted-foreground">{c.summary}</span>
						<span class="mt-2 block text-xs tabular-nums text-muted-foreground">
							{done} of {c.solve.length} exercises solved
						</span>
					</span>
					<ArrowRight
						class="mt-2 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
						aria-hidden="true"
					/>
				</a>
			</li>
		{/each}
	</ol>

	{#if data.planned.length}
		<h2 class="mt-14 text-sm font-semibold text-muted-foreground">Still to come</h2>
		<ol class="mt-4 space-y-3" start={data.chapters.length + 1}>
			{#each data.planned as p, i (p.title)}
				<li class="flex items-start gap-4 rounded-2xl border border-dashed border-border p-5">
					<span
						class="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold tabular-nums text-muted-foreground"
						>{data.chapters.length + i + 1}</span
					>
					<span class="min-w-0">
						<span class="block font-semibold tracking-tight">{p.title}</span>
						<span class="mt-1 block text-sm text-muted-foreground">{p.summary}</span>
						<span class="mt-2 flex flex-wrap gap-1.5">
							{#each p.topics as topic (topic)}
								<span class="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground"
									>{topic}</span
								>
							{/each}
						</span>
					</span>
				</li>
			{/each}
		</ol>
	{/if}
</div>
