<script lang="ts">
	// Commands to run, in a terminal for the visitor's OS. A `#` line is a
	// comment and a blank line a gap. `posix` is for commands that need a
	// POSIX shell: Windows then gets Git Bash and `$`, not PowerShell. `html`
	// is the same text from $lib/server/highlight, as `bash`.
	import Copy from 'lucide-svelte/icons/copy';
	import Check from 'lucide-svelte/icons/check';
	import { oses, only, platform, type Os } from '$lib/platform.svelte';

	import Prompt from './Prompt.svelte';
	import TermWindow from './TermWindow.svelte';

	let {
		code,
		html,
		posix = false,
		os,
		class: className = ''
	}: {
		/** The same commands everywhere, or a set per OS. */
		code: string | Record<Os, string>;
		html?: string | Record<Os, string>;
		posix?: boolean;
		os?: Os;
		class?: string;
	} = $props();

	const title = $derived({
		mac: 'zsh',
		windows: posix ? 'Git Bash' : 'PowerShell',
		linux: 'bash'
	});

	// The highlighter's markup, one entry per line of the code.
	function lines(text: string, marked?: string) {
		const inner = marked?.match(/<code[^>]*>([\s\S]*)<\/code>/)?.[1].split('\n');
		return text.split('\n').map((line, i) => ({
			line,
			html: inner?.[i]?.replace(/^<span class="line">/, '').replace(/<\/span>$/, '')
		}));
	}

	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout>;
	async function copy() {
		const text = typeof code === 'string' ? code : code[os ?? platform.os ?? 'mac'];
		try {
			await navigator.clipboard.writeText(text);
			copied = true;
			clearTimeout(timer);
			timer = setTimeout(() => (copied = false), 1500);
		} catch {
			// No clipboard permission: the commands are still there to select.
		}
	}
</script>

<!-- eslint-disable svelte/no-at-html-tags -- `rich` is produced by shiki at build time -->
{#snippet content(line: string, rich?: string)}{#if rich}<span class="shiki">{@html rich}</span
		>{:else}{line}{/if}{/snippet}

{#snippet body(text: string, marked?: string)}
	{#each lines(text, marked) as { line, html: rich }, i (i)}
		{#if !line.trim()}
			<div class="h-3"></div>
		{:else if line.startsWith('#')}
			<div class="whitespace-pre text-muted-foreground">{@render content(line, rich)}</div>
		{:else}
			<div class="whitespace-pre">
				<span class="text-lime-600 dark:text-lime-400"><Prompt os={posix ? 'linux' : os} /></span
				>{' '}{@render content(line, rich)}
			</div>
		{/if}
	{/each}
{/snippet}

<TermWindow {title} {os} class="not-prose {className}">
	{#snippet actions()}
		<button
			type="button"
			onclick={copy}
			class="inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
			aria-label="Copy commands"
		>
			{#if copied}
				<Check class="h-3.5 w-3.5 text-lime-500" />
				Copied
			{:else}
				<Copy class="h-3.5 w-3.5" />
				Copy
			{/if}
		</button>
	{/snippet}

	<div class="overflow-x-auto px-4 py-4 font-mono text-[13px] leading-relaxed text-foreground">
		{#if typeof code === 'string'}
			{@render body(code, typeof html === 'string' ? html : undefined)}
		{:else}
			{#each oses as target (target)}
				<div class={only(target, os)}>
					{@render body(code[target], typeof html === 'object' ? html[target] : undefined)}
				</div>
			{/each}
		{/if}
	</div>
</TermWindow>
