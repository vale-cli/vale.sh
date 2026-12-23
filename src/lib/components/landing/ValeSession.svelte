<script lang="ts">
	/*
		A Markdown file with what Vale reports in it, one of the rules that
		reported something, and the alert it made.

		The file and its alerts come from src/lib/data/terminal.json, which
		script/terminal.mjs writes by running Vale over script/terminal. Nothing
		here is typed in: change a rule there and run the script, and this
		follows.

		Choosing an underlined word shows its rule and its alert. It opens on a
		rule that's a script.
	*/
	import { tick } from 'svelte';
	import data from '$lib/data/terminal.json';
	import CodeBlock from '$lib/components/CodeBlock.svelte';
	import { others, segments, type Demo } from '$lib/terminal-session';

	/** Each rule's source, highlighted, by the name of its check. */
	let { rules }: { rules: Record<string, string> } = $props();

	const demo = data as unknown as Demo;
	const session = demo.formats.find((f) => f.id === 'md')!;
	const rows = segments({ ...session, skips: [] });

	let chosen = $state(session.alerts.findIndex((a) => a.Check === 'Demo.Anchors'));
	const alert = $derived(session.alerts[chosen]);

	// On a narrow screen the rule sits under the file, often out of sight, so
	// a tap brings it into view. Side by side, the page stays where it is.
	let panel: HTMLElement;
	async function choose(index: number) {
		chosen = index;
		if (matchMedia('(min-width: 1024px)').matches) return;
		await tick();
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		panel.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
	}

	// Vale's colors for each level, in both themes.
	const level: Record<string, { text: string; line: string; bg: string }> = {
		error: {
			text: 'text-red-600 dark:text-red-400',
			line: 'decoration-red-500',
			bg: 'bg-red-500/10'
		},
		warning: {
			text: 'text-amber-600 dark:text-amber-400',
			line: 'decoration-amber-500',
			bg: 'bg-amber-500/10'
		},
		suggestion: {
			text: 'text-sky-600 dark:text-sky-400',
			line: 'decoration-sky-500',
			bg: 'bg-sky-500/10'
		}
	};
</script>

<div class="overflow-hidden rounded-lg border border-border bg-card">
	<div class="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:divide-x lg:divide-border/60">
		<section class="min-w-0 py-4" aria-label="The file, {session.path}">
			<div class="mb-3 px-4 font-mono text-xs text-muted-foreground">{session.path}</div>
			<div class="overflow-x-auto font-mono text-[12.5px] leading-6">
				{#each rows as segs, i (i)}
					<div
						class="flex pr-4 transition-colors {alert.Line === i + 1
							? level[alert.Severity].bg
							: ''}"
					>
						<span class="w-9 shrink-0 select-none pr-3 text-right text-muted-foreground/50"
							>{i + 1}</span
						>
						<code class="whitespace-pre text-foreground/85"
							>{#each segs as seg, j (j)}{#if seg.kind === 'alert'}{@const a =
										session.alerts[seg.index]}<button
										type="button"
										onclick={() => choose(seg.index)}
										aria-pressed={seg.index === chosen}
										class="rounded-sm underline decoration-wavy decoration-from-font underline-offset-4 {level[
											a.Severity
										].line} {seg.index === chosen ? `${level[a.Severity].bg} text-foreground` : ''}"
										aria-label="{a.Severity}: {a.Message}">{seg.text}</button
									>{:else}{seg.text}{/if}{/each}</code
						>
					</div>
				{/each}
			</div>
		</section>

		<section
			bind:this={panel}
			class="min-w-0 scroll-mt-20 border-t border-border/60 p-4 lg:border-t-0"
			aria-label="The rule behind the chosen alert"
		>
			<div class="mb-3 font-mono text-xs text-muted-foreground">
				styles/{alert.Check.replace('.', '/')}.yml
			</div>
			<CodeBlock html={rules[alert.Check]} bare />
		</section>
	</div>

	<div
		class="border-t border-border/60 p-4 font-mono text-[12.5px] leading-relaxed"
		aria-live="polite"
	>
		<div class="text-foreground">
			<span class="text-muted-foreground">{session.path}:{alert.Line}:{alert.Span[0]}</span>
			<span class="mx-2 {level[alert.Severity].text}">{alert.Severity}</span>
			{alert.Message}
		</div>
	</div>
</div>
<p class="mt-3 text-sm leading-relaxed text-muted-foreground">
	Click on an underlined word to see its rule. Rules are written in YAML, and more complex ones can
	include a
	<a
		href="/features/scripts"
		class="text-foreground/85 underline decoration-border underline-offset-4 hover:decoration-foreground"
		>script</a
	>. Vale understands Markdown and
	<a
		href="https://docs.vale.sh/formats/markdown"
		class="text-foreground/85 underline decoration-border underline-offset-4 hover:decoration-foreground"
		>{others.length} other formats</a
	> (including source code).
</p>
