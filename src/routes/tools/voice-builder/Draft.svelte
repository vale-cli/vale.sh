<script lang="ts">
	import Editor, { type Category, type Highlight } from '$lib/components/tools/Editor.svelte';
	import { settled } from '$lib/tools/settle.svelte';
	import { useVale } from '$lib/tools/engine.svelte';
	import { fixFor, type ValeSpec } from '$lib/tools/vale';
	import { HABITS, MEASURES, archive, styleConfig } from '$lib/tools/voice';

	/**
	 * A draft, held to the style the page has built.
	 *
	 * The style goes to the engine as an archive at a blob URL, which the
	 * worker fetches like any staged package. Each build of the style unpacks
	 * at a path of its own, so a rule taken out of it is gone from the next
	 * check.
	 */
	let { name, files }: { name: string; files: Record<string, string> } = $props();

	const SAMPLE = `# Why we moved the docs to a new build

So, we moved the docs. It was time.

The old build took eleven minutes; nobody waited for it. In order to facilitate a more streamlined contribution process, the documentation infrastructure was comprehensively re-architected, and contributors are now able to preview modifications instantaneously.

But is it faster? Yes! A full build now takes forty seconds.`;

	let builds = 0;
	const spec = $derived.by<ValeSpec>(() => {
		const prefix = `/voice/${++builds}`;
		const zip = new Blob([archive(files) as BlobPart], { type: 'application/zip' });
		return {
			packages: [{ url: URL.createObjectURL(zip), prefix }],
			config: styleConfig(name, prefix).replace('[*.{md,txt}]', '[*]')
		};
	});

	let text = $state('');
	const input = settled(() => text, 220);
	const vale = useVale(
		() => input.value,
		() => spec
	);

	// A result for an earlier build of the style is not this one's.
	const placed = $derived(vale.result?.config === spec.config ? vale.result.placed : []);
	const empty = $derived(input.value.trim() === '');
	const pending = $derived(
		!empty && vale.state !== 'failed' && vale.result?.config !== spec.config
	);

	const rule = (check: string) => check.slice(check.indexOf('.') + 1);
	// A metric rule (a measure, or a habit kept) describes the whole draft,
	// so it is a line beside the editor and not a mark in it.
	const measured = $derived(
		new Set(
			Object.entries(files)
				.filter(([, yaml]) => yaml.startsWith('extends: metric'))
				.map(([path]) => path.slice(path.indexOf('/') + 1, -'.yml'.length))
		)
	);
	const labelOf = (name: string) =>
		MEASURES.find((m) => m.rule === name)?.label ?? HABITS[name]?.label ?? name;
	const off = $derived(
		placed
			.filter((p) => measured.has(rule(p.alert.Check)))
			.map((p) => ({ label: labelOf(rule(p.alert.Check)), message: p.alert.Message }))
	);
	const highlights = $derived<Highlight[]>(
		placed
			.filter((p) => !measured.has(rule(p.alert.Check)))
			.map((p) => ({
				from: p.from,
				to: p.to,
				category: 'habit',
				message: p.alert.Message,
				source: HABITS[rule(p.alert.Check)]?.label ?? p.alert.Check,
				fix: fixFor(p.alert)
			}))
	);

	const categories: Category[] = [
		{ id: 'habit', label: 'Habits', tone: 'violet', mark: 'line', hint: 'Not in your writing' }
	];
	const total = $derived(off.length + highlights.length);
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
	<!-- Touching the editor starts the engine, ahead of the first text. -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div class="min-w-0" onfocusin={vale.warm} onpointerdown={vale.warm}>
		<Editor
			bind:value={text}
			{highlights}
			{categories}
			sample={SAMPLE}
			label="A draft"
			minHeight="18rem"
			placeholder="Paste a new draft to hold it to your voice…"
		/>
	</div>

	<aside class="space-y-4 lg:sticky lg:top-24 lg:self-start" aria-live="polite">
		<div class="rounded-2xl border border-border bg-card p-5 shadow-sm">
			<div class="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
				Against your voice
			</div>
			<p class="mt-2 text-sm font-medium text-foreground">
				{#if vale.state === 'failed'}
					The checker didn’t load
				{:else if empty}
					Paste a draft to check it
				{:else if pending}
					Checking with Vale…
				{:else if total === 0}
					The draft reads like your writing
				{:else}
					{total === 1 ? 'One thing is off' : `${total} things are off`}
				{/if}
			</p>
			{#if vale.state === 'failed'}
				<p class="mt-0.5 text-xs leading-5 text-muted-foreground">
					Reload the page to try again.
					{#if vale.error}<span class="block break-words opacity-80">({vale.error})</span>{/if}
				</p>
			{:else if !empty && !pending}
				<ul class="mt-3 space-y-3 text-sm leading-6 text-foreground/85">
					{#each off as m (m.label)}
						<li>
							<span class="font-medium text-amber-600 dark:text-amber-400">{m.label}.</span>
							{m.message}
						</li>
					{/each}
					{#if highlights.length}
						<li>
							<span class="font-medium text-violet-600 dark:text-violet-400">Habits.</span>
							{highlights.length === 1
								? 'One place is marked in the draft.'
								: `${highlights.length} places are marked in the draft.`}
						</li>
					{/if}
				</ul>
			{/if}
		</div>
	</aside>
</div>
