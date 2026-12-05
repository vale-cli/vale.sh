<script lang="ts">
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import { counting } from '$lib/data/quality-gate';

	/*
		The counting test from /blog/quality-gate, as two bars: Vale's run,
		and the mean of the model's. Both found all fourteen long sentences,
		so the bars carry only what it cost to find them. The figures come
		from the post's own data file; change them there.

		The scale is linear on purpose. Vale's bar is a sliver beside the
		other, and that is the finding. It gets a three-pixel floor so it
		stays a mark on the page; the number beside it is the measurement.
	*/
	const vale = counting.find((c) => c.tokens === 0)!;
	const runs = counting.filter((c) => c.tokens > 0);
	const mean = (pick: (c: (typeof runs)[number]) => number) =>
		runs.reduce((n, c) => n + pick(c), 0) / runs.length;
	const model = { seconds: mean((c) => c.seconds), tokens: mean((c) => c.tokens) };

	const time = (s: number) => (s < 1 ? `${Math.round(s * 1000)} ms` : `${s.toFixed(1)} s`);
	const tokens = (n: number) =>
		n === 0 ? 'no tokens' : `${(Math.round(n / 1000) * 1000).toLocaleString('en-US')} tokens`;
	// Vale's time has one significant figure, so the ratio is rounded down
	// to the hundred rather than quoted to the unit.
	const times = Math.floor(model.seconds / vale.seconds / 100) * 100;

	const rows = [
		{
			name: 'Vale',
			note: 'one rule',
			seconds: vale.seconds,
			tokens: vale.tokens,
			width: (vale.seconds / model.seconds) * 100,
			own: true
		},
		{
			name: 'Model review',
			note: `mean of ${runs.length} runs`,
			seconds: model.seconds,
			tokens: model.tokens,
			width: 100,
			own: false
		}
	];
	const summary = `Time to find the same ${vale.of} long sentences in one draft. Vale: ${time(vale.seconds)} and ${tokens(vale.tokens)}. A model review: ${time(model.seconds)} and ${tokens(model.tokens)}.`;
</script>

<div
	class="grid items-center gap-8 rounded-xl border border-border bg-card p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-12"
>
	<div>
		<p class="text-4xl font-semibold tabular-nums tracking-tight text-foreground sm:text-5xl">
			{times}×
			<span class="text-lg font-medium tracking-tight text-muted-foreground">faster</span>
		</p>
		<h3 class="mt-3 text-lg font-medium tracking-tight text-foreground">
			Milliseconds, not tokens.
		</h3>
		<p class="mt-2 text-sm leading-6 text-muted-foreground">
			On one draft, Vale and a model review found the same {vale.of} long sentences. Vale was over
			{times} times faster, and used no tokens.
		</p>
		<a
			href="/blog/quality-gate"
			class="group mt-3 flex w-fit items-center gap-1 text-sm font-medium text-foreground underline decoration-lime-500/40 underline-offset-4 transition-colors hover:text-lime-600 dark:hover:text-lime-400"
		>
			Read the measurements
			<ArrowRight class="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
		</a>
	</div>

	<figure>
		<div class="space-y-6" role="img" aria-label={summary}>
			{#each rows as row (row.name)}
				<div>
					<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
						<span class="text-sm font-medium text-foreground">
							{row.name}
							<span class="font-normal text-muted-foreground">· {row.note}</span>
						</span>
						<span class="font-mono text-sm tabular-nums text-foreground">
							{time(row.seconds)}
							<span class="text-muted-foreground">· {tokens(row.tokens)}</span>
						</span>
					</div>
					<div class="mt-2 h-3 w-full">
						<div
							class="h-full min-w-[3px] rounded-r {row.own
								? 'bg-lime-500'
								: 'bg-muted-foreground/45'}"
							style="width: {row.width}%"
						></div>
					</div>
				</div>
			{/each}
		</div>
		<figcaption class="mt-5 font-mono text-[11px] leading-5 text-muted-foreground">
			Same draft, same {vale.of} findings. Linear scale.
		</figcaption>
	</figure>
</div>
