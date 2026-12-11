<script lang="ts">
	// A score out of 100 as a ring, colored by its band: red under 50,
	// amber under 90, green from there.
	import { grade } from '$lib/tools/audit';

	let { score, size = 'sm' }: { score: number; size?: 'sm' | 'lg' } = $props();

	const R = 53;
	const C = 2 * Math.PI * R;

	const tone = $derived(
		{
			pass: 'text-lime-600 dark:text-lime-400',
			average: 'text-amber-600 dark:text-amber-400',
			fail: 'text-red-600 dark:text-red-400'
		}[grade(score)]
	);
</script>

<span
	class="relative inline-grid shrink-0 place-items-center {tone} {size === 'lg' ? 'h-28 w-28' : 'h-20 w-20'}"
	role="img"
	aria-label="{score} out of 100"
>
	<svg viewBox="0 0 120 120" class="absolute inset-0 -rotate-90" aria-hidden="true">
		<circle cx="60" cy="60" r={R + 4} fill="currentColor" opacity="0.1" />
		<circle
			cx="60"
			cy="60"
			r={R}
			fill="none"
			stroke="currentColor"
			stroke-width="8"
			stroke-linecap="round"
			stroke-dasharray="{(score / 100) * C} {C}"
		/>
	</svg>
	<span
		class="relative font-mono font-medium tabular-nums {size === 'lg' ? 'text-4xl' : 'text-2xl'}"
		>{score}</span
	>
</span>
