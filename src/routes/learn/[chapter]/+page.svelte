<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { MetaTags } from 'svelte-meta-tags';
	import { zipSync, strToU8 } from 'fflate';
	import ArrowLeft from 'lucide-svelte/icons/arrow-left';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import Check from 'lucide-svelte/icons/check';
	import Choice from '$lib/components/learn/Choice.svelte';
	import CodeExercise from '$lib/components/learn/Code.svelte';
	import { stage, type Code } from '$lib/learn/course';
	import { progress } from '$lib/learn/progress.svelte';
	import { createEngine, type Engine, type ValeAlert, type ValeSpec } from '$lib/tools/vale';

	let { data } = $props();

	onMount(progress.load);

	// One engine for the page. Exercises lint one at a time, since the engine
	// drops a waiting request when a newer one arrives.
	let engine: Engine | null = null;
	let queue: Promise<unknown> = Promise.resolve();
	let rev = 0;

	function lint(ex: Code, edited: string): Promise<ValeAlert[]> {
		const job = async () => {
			// Each run unpacks under a fresh path, so no stale file lingers.
			const root = `/learn/${++rev}`;
			const project = stage(ex, edited, root);
			const files = Object.entries(project.files);
			const url = files.length
				? URL.createObjectURL(
						new Blob([zipSync(Object.fromEntries(files.map(([p, t]) => [p, strToU8(t)])))], {
							type: 'application/zip'
						})
					)
				: null;
			const spec: ValeSpec = {
				packages: url ? [{ url, prefix: root }] : [],
				config: project.config,
				format: project.format
			};
			engine ??= createEngine(spec);
			try {
				return (await engine.lint(project.text, spec)) ?? [];
			} catch (e) {
				// A file that doesn't parse takes the worker down with it.
				engine.dispose();
				engine = null;
				throw e;
			} finally {
				if (url) URL.revokeObjectURL(url);
			}
		};
		const next = queue.then(job, job);
		queue = next.catch(() => {});
		return next;
	}

	onDestroy(() => engine?.dispose());

	const solve = $derived(data.exercises.filter((e) => e.ex.kind !== 'read').map((e) => e.ex.id));
	const done = $derived(progress.count(solve));

	const title = $derived(`${data.chapter.title}: Learn Vale, chapter ${data.number}`);
	const url = $derived(`https://vale.sh/learn/${data.chapter.id}`);
</script>

<MetaTags
	{title}
	description={data.chapter.summary}
	canonical={url}
	openGraph={{ url, title, description: data.chapter.summary }}
/>

<div class="mx-auto max-w-5xl px-6 py-14 lg:px-8">
	<a
		href="/learn"
		class="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
	>
		<ArrowLeft class="size-4" aria-hidden="true" /> All chapters
	</a>

	<header class="mt-6">
		<p class="text-base font-semibold text-lime-600 dark:text-lime-400">Chapter {data.number}</p>
		<h1 class="mt-2 text-balance text-4xl font-semibold tracking-tight">{data.chapter.title}</h1>
		<p class="mt-3 max-w-2xl text-pretty text-lg text-muted-foreground">{data.chapter.summary}</p>
		<p class="mt-4 text-sm tabular-nums text-muted-foreground" aria-live="polite">
			{done} of {solve.length} exercises solved
		</p>
	</header>

	<ol class="mt-10 space-y-6">
		{#each data.exercises as item, i (item.ex.id)}
			{@const solved = progress.has(item.ex.id)}
			<li>
				<section
					id={item.ex.id.split('/')[1]}
					class="scroll-mt-24 rounded-2xl border border-border bg-card p-5 sm:p-6"
					aria-labelledby="{item.ex.id}-title"
				>
					<h2
						id="{item.ex.id}-title"
						class="flex items-center gap-3 text-lg font-semibold tracking-tight"
					>
						<span
							class="flex size-7 shrink-0 items-center justify-center rounded-full text-xs tabular-nums {solved
								? 'bg-lime-500 text-white'
								: 'bg-muted text-muted-foreground'}"
						>
							{#if solved}
								<Check class="size-4" aria-label="Solved" />
							{:else}
								{i + 1}
							{/if}
						</span>
						{item.ex.title}
					</h2>

					<div class="prose mt-3 max-w-none dark:prose-invert">
						<!-- eslint-disable-next-line svelte/no-at-html-tags -- the course's own Markdown -->
						{@html item.body}
					</div>

					{#if item.ex.kind === 'choice'}
						<Choice
							name={item.ex.id}
							options={item.options}
							onsolved={() => progress.finish(item.ex.id)}
						/>
					{:else if item.ex.kind === 'code'}
						<CodeExercise
							ex={item.ex}
							hint={item.hint}
							{lint}
							onsolved={() => progress.finish(item.ex.id)}
						/>
					{/if}
				</section>
			</li>
		{/each}
	</ol>

	<footer
		class="mt-12 flex flex-wrap items-start justify-between gap-6 border-t border-border pt-8"
	>
		<div class="text-sm">
			<p class="font-medium">In the docs</p>
			<ul class="mt-2 space-y-1 text-muted-foreground">
				{#each data.chapter.docs as doc (doc.href)}
					<li>
						<a href={doc.href} class="hover:text-foreground hover:underline">{doc.title}</a>
					</li>
				{/each}
			</ul>
		</div>
		{#if data.next}
			<a
				href="/learn/{data.next.id}"
				class="inline-flex items-center gap-2 rounded-lg bg-lime-500 px-4 py-2 text-sm font-semibold text-white hover:bg-lime-600"
			>
				Next: {data.next.title}
				<ArrowRight class="size-4" aria-hidden="true" />
			</a>
		{:else}
			<a
				href="/learn"
				class="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:border-lime-500/50"
			>
				All chapters <ArrowRight class="size-4" aria-hidden="true" />
			</a>
		{/if}
	</footer>
</div>
