<script lang="ts">
	// One small page, and what a rule is handed for the same selector under
	// `doc(...)` and under `raw & doc(...)`. The texts and counts are Vale's
	// own output for this page, not a sketch of it.
	import Figure from './Figure.svelte';

	let { caption, initial = 'pre.fenced' }: { caption?: string; initial?: string } = $props();

	const source = [
		'# Install **Vale**',
		'',
		'Run the installer:',
		'',
		'```sh',
		'brew install vale',
		'```',
		'Then sync your styles:',
		'',
		'* Run the `sync` command.',
		'* Commit the [config](.vale.ini).'
	];

	type Block = {
		/** First and last source line, 1-based. */
		lines: [number, number];
		/** The element's prose, or null when there is none to read. */
		prose: string | null;
		before: number;
		after: number;
	};

	const selections: { selector: string; label: string; none?: string; blocks: Block[] }[] = [
		{
			selector: 'pre.fenced',
			label: 'Code block',
			none: 'Nothing. Code isn’t prose, so there is no text here for a rule to read.',
			blocks: [{ lines: [5, 7], prose: null, before: 1, after: 0 }]
		},
		{
			selector: 'h1',
			label: 'Heading',
			blocks: [{ lines: [1, 1], prose: 'Install Vale', before: 0, after: 1 }]
		},
		{
			selector: 'li',
			label: 'List items',
			blocks: [
				{ lines: [10, 10], prose: 'Run the **** command.', before: 1, after: 0 },
				{ lines: [11, 11], prose: 'Commit the config.', before: 0, after: 1 }
			]
		}
	];

	let active = $state(initial);
	const current = $derived(selections.find((s) => s.selector === active) ?? selections[0]);

	const selected = (n: number) => current.blocks.some((b) => n >= b.lines[0] && n <= b.lines[1]);
	const written = (b: Block) => source.slice(b.lines[0] - 1, b.lines[1]).join('\n');
	const where = (b: Block) =>
		b.lines[0] === b.lines[1] ? `line ${b.lines[0]}` : `lines ${b.lines[0]}–${b.lines[1]}`;

	const tabBtn = (on: boolean) =>
		`rounded-md px-2.5 py-1 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 ${
			on
				? 'bg-lime-500/10 text-foreground'
				: 'text-muted-foreground hover:bg-muted/60 hover:text-foreground'
		}`;
	const head = 'text-[11px] uppercase tracking-wider text-muted-foreground/70';
	const mono = 'font-mono text-[12px] leading-relaxed';
</script>

<Figure {caption} hint="Pick a selector to see what each scope hands the rule.">
	<div class="overflow-hidden rounded-xl border border-border bg-card">
		<div
			class="flex flex-wrap items-center gap-1 border-b border-border px-3 py-2"
			role="tablist"
			aria-label="Selector"
		>
			{#each selections as s}
				<button
					type="button"
					role="tab"
					aria-selected={active === s.selector}
					onclick={() => (active = s.selector)}
					class={tabBtn(active === s.selector)}
				>
					{s.selector}
				</button>
			{/each}
			<span class="ml-auto text-xs text-muted-foreground/70">{current.label}</span>
		</div>

		<div class="grid grid-cols-1 md:grid-cols-2">
			<div class="border-b border-border p-4 md:border-b-0 md:border-r">
				<p class={head}>The page</p>
				<div class="mt-2 overflow-x-auto">
					{#each source as line, i}
						<div
							class="flex gap-3 whitespace-pre rounded-sm px-1 {mono} {selected(i + 1)
								? 'bg-lime-500/10 text-foreground'
								: 'text-muted-foreground'}"
						>
							<span class="w-4 shrink-0 select-none text-right text-muted-foreground/50"
								>{i + 1}</span
							><span>{line || ' '}</span>
						</div>
					{/each}
				</div>
			</div>

			<div class="flex flex-col divide-y divide-border">
				<div class="p-4">
					<p class="{mono} text-foreground">doc({current.selector})</p>
					<p class="mt-0.5 text-xs text-muted-foreground">The prose inside, markup removed.</p>
					<div class="mt-3 space-y-2">
						{#if current.none}
							<p class="text-sm leading-relaxed text-muted-foreground">{current.none}</p>
						{:else}
							{#each current.blocks as b}
								<pre
									class="overflow-x-auto rounded-md bg-muted/60 px-3 py-2 {mono} text-foreground/90">{b.prose}</pre>
							{/each}
						{/if}
					</div>
				</div>

				<div class="p-4">
					<p class="{mono} text-foreground">raw &amp; doc({current.selector})</p>
					<p class="mt-0.5 text-xs text-muted-foreground">
						Each block as written, and where it sits.
					</p>
					<div class="mt-3 space-y-3">
						{#each current.blocks as b}
							<div>
								<pre
									class="overflow-x-auto rounded-md bg-muted/60 px-3 py-2 {mono} text-foreground/90">{written(
										b
									)}</pre>
								<p class="mt-1.5 font-mono text-[11px] text-muted-foreground">
									{where(b)} · blank_before {b.before} · blank_after {b.after}
								</p>
							</div>
						{/each}
					</div>
				</div>
			</div>
		</div>
	</div>
</Figure>
