<script lang="ts">
	/**
	 * One measure as a strip: each piece a dot, the voice's range a band, and
	 * the other writing a diamond. A piece outside the range of the others is
	 * ringed.
	 */
	let {
		label,
		unit,
		pieces,
		range,
		other = null,
		otherLabel = 'Other writing'
	}: {
		label: string;
		unit: string;
		pieces: { name: string; value: number; out: boolean }[];
		range: { min: number; max: number };
		other?: number | null;
		otherLabel?: string;
	} = $props();

	const W = 320;
	const H = 56;
	const PAD = 10;
	const MID = 26;

	// The axis covers every value and the range, with a little room each side.
	const scale = $derived.by(() => {
		const all = [range.min, range.max, ...pieces.map((p) => p.value)];
		if (other != null) all.push(other);
		let lo = Math.min(...all);
		let hi = Math.max(...all);
		const room = (hi - lo || 1) * 0.08;
		lo -= room;
		hi += room;
		return (v: number) => PAD + ((v - lo) / (hi - lo)) * (W - 2 * PAD);
	});

	let hover = $state<{ name: string; value: number; x: number } | null>(null);
	const one = (n: number) => n.toFixed(1);
	const outside = $derived(pieces.filter((p) => p.out).length);
</script>

<figure class="rounded-2xl border border-border bg-card p-4">
	<figcaption class="flex items-baseline justify-between gap-3">
		<span class="text-sm font-medium text-foreground">{label}</span>
		<span class="text-xs tabular-nums text-muted-foreground">
			{one(range.min)} to {one(range.max)}
			{unit}
		</span>
	</figcaption>

	<div class="relative mt-2">
		<svg
			viewBox="0 0 {W} {H}"
			class="block h-auto w-full overflow-visible"
			role="img"
			aria-label="{label}: your range runs from {one(range.min)} to {one(
				range.max
			)}. {pieces.length} pieces{outside
				? `, ${outside} outside the range of the others`
				: ''}.{other != null ? ` ${otherLabel}: ${one(other)}.` : ''}"
		>
			<!-- The range. -->
			<rect
				x={scale(range.min)}
				y={MID - 14}
				width={Math.max(2, scale(range.max) - scale(range.min))}
				height="28"
				rx="4"
				class="fill-lime-500/15"
			/>
			<line x1={PAD} x2={W - PAD} y1={MID} y2={MID} class="stroke-border" stroke-width="1" />

			<!-- Each piece. Spread a little up and down so close values stay apart. -->
			{#each pieces as p, i (i)}
				{@const x = scale(p.value)}
				{@const y = MID + ((i % 3) - 1) * 6}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<g
					onpointerenter={() => (hover = { name: p.name, value: p.value, x })}
					onpointerleave={() => (hover = null)}
				>
					<circle cx={x} cy={y} r="10" fill="transparent" />
					{#if p.out}
						<circle
							cx={x}
							cy={y}
							r="7"
							fill="none"
							class="stroke-amber-600 dark:stroke-amber-400"
							stroke-width="2"
						/>
					{/if}
					<circle cx={x} cy={y} r="4" class="fill-lime-600 stroke-card" stroke-width="2" />
				</g>
			{/each}

			<!-- The other writing. -->
			{#if other != null}
				{@const x = scale(other)}
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<g
					onpointerenter={() => (hover = { name: otherLabel, value: other, x })}
					onpointerleave={() => (hover = null)}
				>
					<circle cx={x} cy={MID} r="11" fill="transparent" />
					<rect
						x={x - 5}
						y={MID - 5}
						width="10"
						height="10"
						transform="rotate(45 {x} {MID})"
						class="fill-violet-600 stroke-card dark:fill-violet-500"
						stroke-width="2"
					/>
				</g>
			{/if}
		</svg>

		{#if hover}
			<div
				class="pointer-events-none absolute -top-8 z-10 max-w-[14rem] -translate-x-1/2 truncate whitespace-nowrap rounded-md border border-border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-sm"
				style="left: {(hover.x / W) * 100}%"
			>
				{hover.name}: <span class="tabular-nums">{one(hover.value)}</span>
			</div>
		{/if}
	</div>
</figure>
