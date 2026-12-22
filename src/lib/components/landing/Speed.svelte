<script lang="ts">
	import Section from './Section.svelte';
	import { projects } from '$lib/data/speed';

	/*
		The runs /features/speed measures, as one bar each. The figures live in
		$lib/data/speed, so the two pages can't disagree. The bars start at zero
		and share a scale.
	*/
	const runs = [...projects].sort((a, b) => a.seconds - b.seconds);
	const longest = Math.max(...runs.map((r) => r.seconds));
	const fmt = new Intl.NumberFormat('en-US');
</script>

<Section
	editorial
	layout="stack"
	id="speed"
	title="Speed"
	lede="The time Vale takes to check all of a project’s documentation, using the configuration in its repository."
>
	<figure>
		<ul class="runs">
			{#each runs as run (run.id)}
				<li>
					<span class="name">{run.name}</span>
					<span class="size">{fmt.format(run.pages)} pages, {run.rules} rules</span>
					<span class="plot">
						<span class="bar" style="--share: {run.seconds / longest}"></span>
						<span class="value">{run.seconds.toFixed(2)} s</span>
					</span>
				</li>
			{/each}
		</ul>
		<figcaption>
			Vale v3.30.0 on an Apple M1 with 8 cores.
			<a href="/features/speed">See how we measured it</a>
		</figcaption>
	</figure>
</Section>

<style>
	.runs {
		display: grid;
		gap: 20px;
	}
	li {
		display: grid;
		grid-template-columns: 150px 170px minmax(0, 1fr);
		align-items: center;
		font-size: 15px;
	}
	.name {
		font-weight: 500;
	}
	.size {
		font-size: 14px;
		font-variant-numeric: tabular-nums;
		color: hsl(var(--muted-foreground));
	}
	/* The value follows its bar, so the longest bar leaves room for one. */
	.plot {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.bar {
		width: calc((100% - 72px) * var(--share));
		height: 16px;
		border-radius: 0 4px 4px 0;
		background: hsl(var(--primary));
	}
	.value {
		font-size: 14px;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	figcaption {
		margin-top: 32px;
		font-size: 14px;
		line-height: 1.6;
		color: hsl(var(--muted-foreground));
	}
	figcaption a {
		color: hsl(var(--foreground));
		text-decoration: underline;
		text-decoration-color: hsl(var(--border));
		text-underline-offset: 4px;
	}
	figcaption a:hover {
		text-decoration-color: currentColor;
	}
	@media (max-width: 700px) {
		li {
			grid-template-columns: 1fr auto;
			gap: 6px 12px;
		}
		.plot {
			grid-column: 1 / -1;
		}
	}
	@media (forced-colors: active) {
		.bar {
			background: CanvasText;
			forced-color-adjust: none;
		}
	}
</style>
