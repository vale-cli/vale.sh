<script lang="ts">
	// A terminal window whose frame follows the visitor's OS: traffic lights
	// on macOS, a tab and caption buttons on Windows, a centered title and
	// round controls on Linux. `os` pins one frame; what the window holds is
	// the caller's.
	import type { Snippet } from 'svelte';
	import { oses, only, type Os } from '$lib/platform.svelte';

	let {
		title,
		os,
		size = 'sm',
		actions,
		children,
		class: className = ''
	}: {
		/** One title, or one per OS. */
		title: string | Record<Os, string>;
		os?: Os;
		size?: 'sm' | 'md';
		/** Buttons for the title bar, such as copy. */
		actions?: Snippet;
		children: Snippet;
		class?: string;
	} = $props();
</script>

<div
	class="term overflow-hidden rounded-xl border border-border bg-card shadow-sm {className}"
	data-pin={os}
	data-size={size}
>
	<div class="bar border-b border-border/60 bg-muted/40">
		<span class="dots" aria-hidden="true">
			<i class="bg-red-500/80"></i><i class="bg-amber-500/80"></i><i class="bg-lime-500/80"></i>
		</span>
		<span class="title select-none font-mono text-xs text-muted-foreground">
			<svg class="glyph" viewBox="0 0 16 16" aria-hidden="true">
				<path d="M3 4.5 6.5 8 3 11.5M8 11.5h5" />
			</svg>
			{#if typeof title === 'string'}{title}{:else}{#each oses as target (target)}<span
						class={only(target, os)}>{title[target]}</span
					>{/each}{/if}
		</span>
		{#if actions}<span class="actions">{@render actions()}</span>{/if}
		<span class="caption win text-muted-foreground" aria-hidden="true">
			<svg viewBox="0 0 10 10"><path d="M1 5h8" /></svg>
			<svg viewBox="0 0 10 10"><path d="M1.5 1.5h7v7h-7z" /></svg>
			<svg viewBox="0 0 10 10"><path d="m1.5 1.5 7 7m0-7-7 7" /></svg>
		</span>
		<span class="caption gnome text-muted-foreground" aria-hidden="true">
			<i><svg viewBox="0 0 10 10"><path d="M2.5 6.5h5" /></svg></i>
			<i><svg viewBox="0 0 10 10"><path d="M3 3h4v4H3z" /></svg></i>
			<i><svg viewBox="0 0 10 10"><path d="m3 3 4 4m0-4-4 4" /></svg></i>
		</span>
	</div>
	{@render children()}
</div>

<style>
	.term {
		--dot: 10px;
		--pad-y: 6px;
		--pad-x: 14px;
	}
	.term[data-size='md'] {
		--dot: 12px;
		--pad-y: 12px;
		--pad-x: 16px;
	}
	.bar {
		position: relative;
		display: flex;
		align-items: center;
		gap: 8px;
		padding: var(--pad-y) var(--pad-x);
	}
	.dots {
		display: flex;
		gap: calc(var(--dot) * 0.6);
	}
	.dots i {
		width: var(--dot);
		height: var(--dot);
		border-radius: 50%;
	}
	.title {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		white-space: nowrap;
	}
	.actions {
		display: inline-flex;
		margin-left: auto;
	}
	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 1;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.glyph {
		display: none;
		width: 12px;
		height: 12px;
		stroke-width: 1.5;
	}
	.caption {
		display: none;
		align-items: center;
	}
	.caption svg {
		width: 10px;
		height: 10px;
	}

	/* Windows: the title is a tab that opens onto the body. */
	:global(:root[data-os='windows']) .term:not([data-pin]) .dots,
	.term[data-pin='windows'] .dots {
		display: none;
	}
	:global(:root[data-os='windows']) .term:not([data-pin]) .bar,
	.term[data-pin='windows'] .bar {
		padding: calc(var(--pad-y) * 0.5 + 2px) 0 0 8px;
		align-items: stretch;
	}
	:global(:root[data-os='windows']) .term:not([data-pin]) .title,
	.term[data-pin='windows'] .title {
		margin-bottom: -1px;
		padding: calc(var(--pad-y) * 0.5 + 2px) 14px;
		border: 1px solid hsl(var(--border) / 0.6);
		border-bottom: 0;
		border-radius: 6px 6px 0 0;
		background: hsl(var(--card));
		color: hsl(var(--foreground));
	}
	:global(:root[data-os='windows']) .term:not([data-pin]) .glyph,
	.term[data-pin='windows'] .glyph {
		display: block;
	}
	:global(:root[data-os='windows']) .term:not([data-pin]) .actions,
	.term[data-pin='windows'] .actions {
		align-items: center;
		padding-bottom: calc(var(--pad-y) * 0.5 + 2px);
	}
	:global(:root[data-os='windows']) .term:not([data-pin]) .win,
	.term[data-pin='windows'] .win {
		display: flex;
		align-items: stretch;
		margin-top: calc(var(--pad-y) * -0.5 - 2px);
	}
	.actions + .win {
		margin-left: 0;
	}
	.win {
		margin-left: auto;
	}
	.win svg {
		box-sizing: content-box;
		height: auto;
		padding: 0 14px;
	}

	/* Linux: the title sits in the middle, the controls on the right. */
	:global(:root[data-os='linux']) .term:not([data-pin]) .dots,
	.term[data-pin='linux'] .dots {
		display: none;
	}
	:global(:root[data-os='linux']) .term:not([data-pin]) .title,
	.term[data-pin='linux'] .title {
		position: absolute;
		left: 50%;
		transform: translateX(-50%);
	}
	:global(:root[data-os='linux']) .term:not([data-pin]) .gnome,
	.term[data-pin='linux'] .gnome {
		display: flex;
		gap: 6px;
	}
	/* Holds the bar's height when nothing else is in the flow. */
	.gnome {
		margin-left: auto;
		min-height: var(--dot);
	}
	.actions + .caption + .gnome {
		margin-left: 0;
	}
	.gnome i {
		display: grid;
		place-items: center;
		width: calc(var(--dot) + 6px);
		height: calc(var(--dot) + 6px);
		margin-block: -3px;
		border-radius: 50%;
		background: hsl(var(--foreground) / 0.08);
	}
	.gnome svg {
		width: 8px;
		height: 8px;
		stroke-width: 1.25;
	}
</style>
