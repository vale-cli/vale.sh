<script lang="ts">
	/*
		A Markdown file with every alert Vale reports in it, each one in the
		margin beside its line, and the rule behind the chosen one.

		The file and its alerts come from src/lib/data/terminal.json, which
		script/terminal.mjs writes by running Vale over script/terminal.
		Nothing here is typed in.
	*/
	import data from '$lib/data/terminal.json';
	import CodeBlock from '$lib/components/CodeBlock.svelte';
	import { others, segments, type Demo } from '$lib/terminal-session';

	/** Each rule's source, highlighted, by the name of its check. */
	let { rules }: { rules: Record<string, string> } = $props();

	const demo = data as unknown as Demo;
	const session = demo.formats.find((f) => f.id === 'md')!;
	const rows = segments({ ...session, skips: [] });

	const LINE = 28;
	const NOTE = 50;
	// Each note sits at its line, or under the note before it when two lines
	// are too close for both.
	const notes = session.alerts.reduce<{ line: number; note: number }[]>((out, a) => {
		const line = (a.Line - 0.5) * LINE;
		const last = out.at(-1)?.note ?? -NOTE;
		return [...out, { line, note: Math.max(line, last + NOTE) }];
	}, []);
	const height = Math.max(rows.length * LINE, notes.at(-1)!.note + NOTE / 2 + 8);

	let chosen = $state(session.alerts.findIndex((a) => a.Check === 'Demo.Login'));
	const alert = $derived(session.alerts[chosen]);
</script>

<figure>
	<div class="sheet">
		<div class="file" style="min-height: {height}px" role="group" aria-label={session.path}>
			{#each rows as segs, i (i)}
				{@const flagged = session.alerts.findIndex((a) => a.Line === i + 1)}
				<div class="row">
					<code
						>{#each segs as seg, j (j)}{#if seg.kind === 'alert'}{@const a =
									session.alerts[seg.index]}<button
									type="button"
									class="word {a.Severity}"
									aria-pressed={seg.index === chosen}
									aria-label="{seg.text}, {a.Severity}: {a.Message}"
									onclick={() => (chosen = seg.index)}>{seg.text}</button
								>{:else}{seg.text}{/if}{/each}</code
					>
					{#if flagged >= 0}
						<span
							class="lead {session.alerts[flagged].Severity}"
							class:on={flagged === chosen}
							aria-hidden="true"
						></span>
					{/if}
				</div>
			{/each}
		</div>

		<svg class="leads" width="32" {height} aria-hidden="true">
			{#each notes as n, i (i)}
				<path
					class={session.alerts[i].Severity}
					class:on={i === chosen}
					d="M0 {n.line} L32 {n.note}"
				/>
			{/each}
		</svg>

		<ol class="notes">
			{#each session.alerts as a, i (i)}
				<li style="--y: {notes[i].note}px">
					<button
						type="button"
						class={a.Severity}
						aria-pressed={i === chosen}
						onclick={() => (chosen = i)}
					>
						<span class="message">{a.Message}</span>
						<span class="where">{a.Line}:{a.Span[0]} {a.Severity}</span>
					</button>
				</li>
			{/each}
		</ol>
	</div>

	<div class="rule" aria-live="polite">
		<p>
			<code>styles/{alert.Check.replace('.', '/')}.yml</code>
		</p>
		<CodeBlock html={rules[alert.Check]} bare />
	</div>
	<figcaption>
		Click on a note to see its rule. Rules are written in YAML, and more complex ones can include a
		<a href="/features/scripts">script</a>. Vale understands Markdown and
		<a href="https://docs.vale.sh/formats/markdown">{others.length} other formats</a> (including source
		code).
	</figcaption>
</figure>

<style>
	.sheet,
	.rule {
		border: 1px solid hsl(var(--border) / 0.6);
		background: hsl(var(--card));
	}
	.sheet {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 32px 400px;
		padding: 24px 16px 20px 28px;
		border-radius: 16px 16px 0 0;
	}
	.row {
		display: flex;
		align-items: center;
		height: 28px;
	}
	.row code {
		font:
			14px/28px ui-monospace,
			monospace;
		white-space: pre;
	}
	/* The line from the text to its note: quiet until its note is chosen. */
	.lead {
		flex: 1;
		margin-left: 10px;
		border-top: 1px solid hsl(var(--border));
	}
	.leads path {
		stroke: hsl(var(--border));
		stroke-width: 1;
	}
	.lead.on {
		border-color: var(--level);
	}
	.leads path.on {
		stroke: var(--level);
	}
	.word {
		font: inherit;
		text-decoration: underline wavy var(--level) 1px;
		text-underline-offset: 5px;
		cursor: pointer;
	}
	.word[aria-pressed='true'] {
		border-radius: 3px;
		background: color-mix(in srgb, var(--level) 12%, transparent);
	}
	.notes {
		position: relative;
	}
	.notes li {
		position: absolute;
		top: calc(var(--y) - 11px);
		width: 100%;
	}
	.notes button {
		display: block;
		width: 100%;
		padding-left: 8px;
		text-align: left;
		font-size: 13.5px;
		line-height: 22px;
		color: hsl(var(--muted-foreground));
	}
	.message,
	.where {
		display: block;
	}
	.notes button:hover .message,
	.notes button[aria-pressed='true'] .message {
		color: hsl(var(--foreground));
	}
	.where {
		font:
			12px/16px ui-monospace,
			monospace;
		color: var(--level);
	}
	button:focus-visible {
		outline: 2px solid hsl(var(--ring));
		outline-offset: 2px;
	}
	.rule {
		padding: 20px 28px 24px;
		border-top: 0;
		border-radius: 0 0 16px 16px;
	}
	.rule p {
		margin-bottom: 12px;
		font:
			12px/1.6 ui-monospace,
			monospace;
		color: hsl(var(--muted-foreground));
	}
	figcaption {
		margin-top: 12px;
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
	.error {
		--level: #dc2626;
	}
	.warning {
		--level: #b45309;
	}
	.suggestion {
		--level: #0369a1;
	}
	:global(.dark) .error {
		--level: #f87171;
	}
	:global(.dark) .warning {
		--level: #fbbf24;
	}
	:global(.dark) .suggestion {
		--level: #38bdf8;
	}
	@media (max-width: 960px) {
		.sheet {
			grid-template-columns: minmax(0, 1fr);
			padding: 20px;
		}
		.file {
			min-height: 0 !important;
			overflow-x: auto;
		}
		.lead,
		.leads {
			display: none;
		}
		.notes {
			margin-top: 16px;
			border-top: 1px solid hsl(var(--border) / 0.6);
		}
		.notes li {
			position: static;
			padding-block: 10px;
		}
		.notes li:not(:last-child) {
			border-bottom: 1px solid hsl(var(--border) / 0.6);
		}
		.notes button {
			padding-left: 0;
		}
		.rule {
			padding: 20px;
		}
	}
	/* Small enough for the file's longest line to fit a phone. */
	@media (max-width: 480px) {
		.row code {
			font-size: 11px;
		}
	}
</style>
