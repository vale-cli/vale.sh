<script lang="ts">
	// What the agent or a script printed, in the blog's terminal window. The
	// text is the real output; color marks only what the reader should find
	// first: the headings, what passed, and what did not.
	import { doctor, proposal, type Tone } from '$lib/data/onboard';

	import TermWindow from '$lib/components/term/TermWindow.svelte';
	import Figure from './Figure.svelte';

	let { name, title, caption }: { name: 'proposal' | 'doctor'; title: string; caption?: string } =
		$props();

	const lines = $derived(name === 'proposal' ? proposal : doctor);

	const tones: Record<Tone, string> = {
		head: 'font-semibold text-foreground',
		good: 'font-semibold text-lime-600 dark:text-lime-400',
		bad: 'font-semibold text-rose-600 dark:text-rose-400',
		muted: 'text-muted-foreground'
	};
</script>

<Figure {caption}>
	<TermWindow {title}>
		<div class="overflow-x-auto px-4 py-4 font-mono text-[12.5px] leading-relaxed">
			{#each lines as line, i (i)}
				<div class="whitespace-pre text-foreground/80">
					{#if typeof line === 'string'}{line || ' '}{:else}{#each line as [text, tone], j (j)}<span
								class={tone ? tones[tone] : ''}>{text}</span
							>{/each}{/if}
				</div>
			{/each}
		</div>
	</TermWindow>
</Figure>
