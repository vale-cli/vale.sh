<script lang="ts">
	import { onMount } from 'svelte';
	import Check from 'lucide-svelte/icons/check';
	import Circle from 'lucide-svelte/icons/circle';
	import Lightbulb from 'lucide-svelte/icons/lightbulb';
	import RotateCcw from 'lucide-svelte/icons/rotate-ccw';
	import Eye from 'lucide-svelte/icons/eye';
	import LoaderCircle from 'lucide-svelte/icons/loader-circle';
	import CodeEditor, { type Mark } from '$lib/components/explorer/CodeEditor.svelte';
	import { fileName, judge, starter, type Code } from '$lib/learn/course';
	import { fixFor, place, type ValeAlert } from '$lib/tools/vale';

	/**
	 * A code exercise: one file of a small project to edit, and the document
	 * Vale lints with it. Each edit lints again, and the exercise is solved
	 * when the alerts are exactly the ones it expects.
	 */
	let {
		ex,
		hint,
		lint,
		onsolved
	}: {
		ex: Code;
		/** The hint, as HTML. */
		hint: string;
		lint: (ex: Code, edited: string) => Promise<ValeAlert[]>;
		onsolved?: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(starter(ex));
	let alerts = $state<ValeAlert[] | null>(null);
	// What the alerts were reported for.
	let linted = $state<{ value: string; text: string } | null>(null);
	let error = $state<string | null>(null);
	let busy = $state(false);
	let hinted = $state(false);
	let seen = false;
	let card: HTMLElement;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let run = 0;

	const edits = $derived(
		ex.edit === 'config' ? 'ini' : ex.edit.endsWith('.yml') ? 'yaml' : 'markdown'
	);
	const text = $derived(ex.edit === 'text' ? value : ex.text);
	// The project's other files, to read.
	const others = $derived(
		[
			...(ex.edit === 'config' ? [] : [{ name: fileName(ex, 'config'), text: ex.config }]),
			...Object.entries(ex.styles)
				.filter(([path]) => path !== ex.edit)
				.map(([path, body]) => ({ name: fileName(ex, path), text: body }))
		].filter((f) => f.text.trim())
	);

	async function check() {
		const mine = ++run;
		busy = true;
		try {
			const sent = value;
			const out = await lint(ex, sent);
			if (mine !== run) return;
			alerts = out;
			linted = { value: sent, text: ex.edit === 'text' ? sent : ex.text };
			error = null;
		} catch (e) {
			if (mine !== run) return;
			alerts = null;
			linted = null;
			error = e instanceof Error ? e.message : String(e);
		} finally {
			if (mine === run) busy = false;
		}
	}

	// Edits lint again after a pause; nothing runs until the card is on screen.
	function schedule() {
		if (!seen) return;
		clearTimeout(timer);
		timer = setTimeout(check, 400);
	}

	onMount(() => {
		const io = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					seen = true;
					io.disconnect();
					check();
				}
			},
			{ rootMargin: '200px' }
		);
		io.observe(card);
		return () => {
			io.disconnect();
			clearTimeout(timer);
		};
	});

	function set(next: string) {
		value = next;
		schedule();
	}

	// The verdict is for the file as it was linted, not as it is mid-edit.
	const verdict = $derived(alerts && linted ? judge(ex, alerts, linted.value) : null);

	$effect(() => {
		if (verdict?.pass) onsolved?.();
	});

	const marks = $derived.by((): Mark[] | null => {
		if (!alerts || !linted || linted.text !== text) return null;
		return place(text, alerts).map((p) => ({ from: p.from, to: p.to, severity: p.alert.Severity }));
	});

	const tone: Record<string, string> = {
		error: 'text-rose-600 dark:text-rose-400',
		warning: 'text-amber-600 dark:text-amber-400',
		suggestion: 'text-sky-600 dark:text-sky-400'
	};

	const button =
		'inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground';
</script>

<div bind:this={card} class="mt-4">
	<div class="grid gap-3 {ex.edit === 'text' ? '' : 'lg:grid-cols-2'}">
		<div class="min-w-0">
			<span class="text-xs font-medium text-muted-foreground">
				{fileName(ex)}
				<span class="ml-1 rounded bg-lime-500/15 px-1.5 py-0.5 text-lime-700 dark:text-lime-300"
					>edit</span
				>
			</span>
			<CodeEditor
				bind:value
				lang={edits}
				label={fileName(ex)}
				marks={ex.edit === 'text' ? marks : null}
				rows={8}
				maxRows={22}
				oninput={schedule}
			/>
		</div>
		{#if ex.edit !== 'text'}
			<div class="min-w-0">
				<span class="text-xs font-medium text-muted-foreground">{fileName(ex, 'text')}</span>
				<CodeEditor
					value={ex.text}
					lang="markdown"
					label={fileName(ex, 'text')}
					{marks}
					rows={8}
					maxRows={22}
					readonly
				/>
			</div>
		{/if}
	</div>

	<div class="mt-3 grid gap-3 lg:grid-cols-2">
		<div class="rounded-lg border border-dashed border-border p-3 text-xs" aria-live="polite">
			<p class="mb-2 font-medium text-muted-foreground">Vale reports</p>
			{#if error}
				<p class="whitespace-pre-wrap break-words text-rose-600 dark:text-rose-400">{error}</p>
			{:else if alerts === null}
				<p class="flex items-center gap-2 text-muted-foreground">
					<LoaderCircle class="size-3.5 animate-spin" /> Loading Vale…
				</p>
			{:else if alerts.length === 0}
				<p class="text-muted-foreground">No alerts{busy ? '…' : '.'}</p>
			{:else}
				<ul class="space-y-1.5 font-mono">
					{#each alerts as a, i (i)}
						<li class="break-words">
							<span class="text-muted-foreground">{a.Line}:{a.Span[0]}</span>
							<span class={tone[a.Severity] ?? ''}>{a.Severity}</span>
							{a.Message}
							<span class="text-muted-foreground">{a.Check}</span>
							{#if fixFor(a)}<span class="text-lime-700 dark:text-lime-300"
									>fix: {fixFor(a)?.label}</span
								>{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</div>

		<div
			class="rounded-lg border p-3 text-xs {verdict?.pass
				? 'border-lime-500/60 bg-lime-500/10'
				: 'border-border'}"
			aria-live="polite"
		>
			<p class="mb-2 font-medium text-muted-foreground">
				{verdict?.pass ? 'Solved' : 'To solve it, Vale reports exactly this'}
			</p>
			{#if ex.expect.length === 0}
				<p class="flex items-center gap-2">
					{#if verdict?.pass}
						<Check class="size-3.5 text-lime-600 dark:text-lime-400" aria-label="Done" />
					{:else}
						<Circle class="size-3.5 text-muted-foreground" aria-label="Not yet" />
					{/if}
					No alerts.
				</p>
			{:else}
				<ul class="space-y-1.5">
					{#each ex.expect as want, i (i)}
						{@const met = verdict?.goals[i]?.met}
						<li class="flex items-start gap-2">
							{#if met}
								<Check
									class="mt-0.5 size-3.5 shrink-0 text-lime-600 dark:text-lime-400"
									aria-label="Reported"
								/>
							{:else}
								<Circle
									class="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
									aria-label="Not reported"
								/>
							{/if}
							<span class="min-w-0 break-words">
								Line {want.line}{#if want.match}: <span class="font-mono">{want.match}</span>{/if}
								{#if want.severity}
									as <span class={tone[want.severity]}>{want.severity}</span>{/if}
								{#if want.check}<span class="text-muted-foreground">{want.check}</span>{/if}
								{#if want.message}<span class="block text-muted-foreground">{want.message}</span
									>{/if}
								{#if want.fix !== undefined}
									<span class="block text-muted-foreground">
										with a fix: {want.fix === '' ? 'remove it' : `use “${want.fix}”`}
									</span>
								{/if}
							</span>
						</li>
					{/each}
				</ul>
			{/if}
			{#if verdict && verdict.extra.length}
				<p class="mt-2 text-rose-600 dark:text-rose-400">
					And nothing else. Not expected:
					{#each verdict.extra as a, i (i)}
						<span class="font-mono">{a.Match}</span> on line {a.Line}{i < verdict.extra.length - 1
							? ', '
							: '.'}
					{/each}
				</p>
			{/if}
			{#if verdict && verdict.dropped.length}
				<p class="mt-2 text-rose-600 dark:text-rose-400">
					Keep the page's meaning. It no longer says:
					{#each verdict.dropped as phrase, i (phrase)}
						“{phrase}”{i < verdict.dropped.length - 1 ? ', ' : '.'}
					{/each}
				</p>
			{/if}
		</div>
	</div>

	<div class="mt-2 flex flex-wrap items-center gap-1">
		<button type="button" class={button} onclick={() => (hinted = !hinted)} aria-expanded={hinted}>
			<Lightbulb class="size-3.5" />
			{hinted ? 'Hide hint' : 'Hint'}
		</button>
		<button type="button" class={button} onclick={() => set(ex.solution)}>
			<Eye class="size-3.5" /> Show solution
		</button>
		{#if value !== starter(ex)}
			<button type="button" class={button} onclick={() => set(starter(ex))}>
				<RotateCcw class="size-3.5" /> Reset
			</button>
		{/if}
	</div>

	{#if hinted}
		<div class="hint mt-2 rounded-lg bg-muted px-4 py-3 text-sm">
			<!-- eslint-disable-next-line svelte/no-at-html-tags -- the course's own Markdown -->
			{@html hint}
		</div>
	{/if}

	{#if others.length}
		<details class="mt-3 text-sm">
			<summary
				class="cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground"
			>
				The project's other files ({others.length})
			</summary>
			<div class="mt-2 grid gap-3 lg:grid-cols-2">
				{#each others as file (file.name)}
					<div class="min-w-0">
						<span class="text-xs font-medium text-muted-foreground">{file.name}</span>
						<pre
							class="mt-1 overflow-x-auto rounded-lg border border-border p-3 font-mono text-xs leading-5">{file.text.trimEnd()}</pre>
					</div>
				{/each}
			</div>
		</details>
	{/if}
</div>

<style>
	.hint :global(p) {
		margin: 0;
	}
	.hint :global(code) {
		border-radius: 0.25rem;
		background: hsl(var(--background));
		padding: 0.1rem 0.3rem;
		font-size: 0.85em;
	}
</style>
