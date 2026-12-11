<script lang="ts">
	import Check from 'lucide-svelte/icons/check';
	import X from 'lucide-svelte/icons/x';

	/**
	 * A multiple-choice question. Each option answers back when it is picked,
	 * and a wrong pick leaves the others open to try.
	 */
	let {
		name,
		options,
		onsolved
	}: {
		name: string;
		options: { text: string; feedback: string; correct?: boolean }[];
		onsolved?: () => void;
	} = $props();

	let picked = $state<number | null>(null);

	function pick(i: number) {
		picked = i;
		if (options[i].correct) onsolved?.();
	}
</script>

<fieldset class="mt-4 space-y-2">
	<legend class="sr-only">Options</legend>
	{#each options as option, i (i)}
		{@const chosen = picked === i}
		<label
			class="flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-sm transition-colors {chosen
				? option.correct
					? 'border-lime-500/60 bg-lime-500/10'
					: 'border-rose-500/50 bg-rose-500/10'
				: 'border-border hover:border-lime-500/40'}"
		>
			<input
				type="radio"
				{name}
				value={i}
				checked={chosen}
				onchange={() => pick(i)}
				class="mt-0.5 border-border text-lime-600 focus:ring-lime-500"
			/>
			<span class="answer min-w-0">
				<!-- eslint-disable-next-line svelte/no-at-html-tags -- the course's own Markdown -->
				{@html option.text}
			</span>
		</label>
		{#if chosen}
			<div
				class="answer flex items-start gap-2 rounded-lg px-4 py-2 text-sm {option.correct
					? 'text-lime-700 dark:text-lime-300'
					: 'text-rose-700 dark:text-rose-300'}"
				role="status"
			>
				{#if option.correct}
					<Check class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
				{:else}
					<X class="mt-0.5 size-4 shrink-0" aria-hidden="true" />
				{/if}
				<div class="min-w-0 text-foreground">
					<!-- eslint-disable-next-line svelte/no-at-html-tags -- the course's own Markdown -->
					{@html option.feedback}
				</div>
			</div>
		{/if}
	{/each}
</fieldset>

<style>
	.answer :global(p) {
		margin: 0;
	}
	.answer :global(code) {
		border-radius: 0.25rem;
		background: hsl(var(--muted));
		padding: 0.1rem 0.3rem;
		font-size: 0.85em;
	}
</style>
