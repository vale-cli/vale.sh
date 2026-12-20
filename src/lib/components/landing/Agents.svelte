<script lang="ts">
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import Sparkles from 'lucide-svelte/icons/sparkles';
	import Zap from 'lucide-svelte/icons/zap';
	import Server from 'lucide-svelte/icons/server';
	import Section from './Section.svelte';
	import TermWindow from '$lib/components/term/TermWindow.svelte';
	import { counting } from '$lib/data/quality-gate';
	import BrandIcon from './BrandIcon.svelte';

	// The counting test from /blog/quality-gate: which of thirty sentences run
	// past 25 words. Both found all fourteen; the bars are what it took.
	const model = counting.filter((c) => c.tokens > 0);
	const vale = counting.find((c) => c.tokens === 0)!;
	const modelSeconds = model.reduce((n, c) => n + c.seconds, 0) / model.length;
	const timing = [
		{
			label: 'A model',
			seconds: modelSeconds,
			note: `${Math.round(model[0].tokens / 1000)}k tokens`
		},
		{ label: 'Vale', seconds: vale.seconds, note: 'no tokens' }
	];

	// The clients /agents has setup for, in its order. Codex wears OpenAI's
	// mark, which Simple Icons files under ChatGPT.
	const clients = [
		{ name: 'Claude Code', slug: 'claude', id: 'claude' },
		{ name: 'Cursor', slug: 'cursor', id: 'cursor' },
		{ name: 'VS Code', slug: 'vscode', id: 'vscode' },
		{ name: 'Codex', slug: 'chatgpt', id: 'codex' },
		{ name: 'Gemini CLI', slug: 'googlegemini', id: 'gemini' }
	];

	// The landing page's summary of /agents, in the order the loop meets the
	// pieces.
	const pieces = [
		{
			icon: Zap,
			title: 'Hooks',
			href: '/agents#hook',
			body: 'Lint each file the assistant writes and each commit it makes, and hand the alerts back in the same turn.'
		},
		{
			icon: Server,
			title: 'MCP server',
			href: '/agents#mcp',
			body: 'Vale includes an MCP server that exposes its engine as tools. The assistant lints a draft with your rules, and a rule it writes is compiled and tested before you see it.'
		},
		{
			icon: Sparkles,
			title: 'Skills',
			href: '/agents#skills',
			body: 'One-prompt onboarding, style choices, rules from your style guide, fixes, CI, and commit messages, each run through the CLI in your repository.'
		}
	];
</script>

<Section
	editorial
	tone="dark"
	id="agents"
	eyebrow="Vale for agents"
	accent
	title="Your assistant writes the docs. Something should check them."
	lede="A model writes plausible prose with confidence either way. Vale tells it which sentences break your style, in the turn it wrote them."
>
	<div class="grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
		<!--
			The hook's own wording, from the run pictured on /agents. A clean file
			gets no output at all, which is why the last line is a note and not a
			check mark.
		-->
		<div class="min-w-0">
			<TermWindow title="claude — docs" size="md">
				<div
					class="overflow-x-auto whitespace-nowrap p-4 font-mono text-[13px] leading-[1.75]"
					role="img"
					aria-label="The edit hook at work: the assistant edits docs/install.md, Vale reports a House.Terms error on line 4, use allowlist instead of whitelist, the assistant edits the file again, and the hook has nothing left to report."
				>
					<div>
						<span class="text-lime-400">assistant</span> › Edit docs/install.md
					</div>
					<div class="mt-2 text-muted-foreground">
						Vale reports 1 alert(s) at error level or above in this file:
					</div>
					<div class="text-red-400">
						&nbsp;&nbsp;line 4: House.Terms [error] — Use 'allowlist' instead of 'whitelist'.
					</div>
					<div class="mt-2">
						<span class="text-lime-400">assistant</span> › Edit docs/install.md
					</div>
					<div class="text-muted-foreground/70">&nbsp;&nbsp;↳ no output (nothing left to fix)</div>
				</div>
			</TermWindow>

			<!-- Drawn, since it's the claim with a measurement behind it. -->
			<figure class="mt-8">
				<figcaption class="text-sm text-muted-foreground">
					Which of 30 sentences run past 25 words? Both found all 14.
				</figcaption>
				<div class="mt-3 grid gap-2">
					{#each timing as t (t.label)}
						<div class="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-3 text-sm">
							<span class="font-medium">{t.label}</span>
							<span class="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
								<span
									class="h-5 shrink-0 rounded-sm {t.label === 'Vale'
										? 'bg-lime-400'
										: 'bg-muted-foreground/40'}"
									style="width: max(3px, {(t.seconds / modelSeconds) * 60}%)"
								></span>
								<span class="whitespace-nowrap font-mono text-xs text-muted-foreground"
									>{t.seconds < 1 ? t.seconds.toFixed(2) : t.seconds.toFixed(1)} s · {t.note}</span
								>
							</span>
						</div>
					{/each}
				</div>
				<a
					href="/blog/quality-gate"
					class="mt-3 inline-block text-xs text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
					>From “The model writes the rules. The rules check the docs.”</a
				>
			</figure>
		</div>

		<ul class="divide-y divide-border border-y border-border">
			{#each pieces as piece (piece.title)}
				<li>
					<a
						href={piece.href}
						class="group flex items-start gap-4 py-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
					>
						<span
							class="mt-0.5 inline-flex shrink-0 rounded-lg bg-lime-500/10 p-2 text-lime-600 dark:text-lime-400"
						>
							<piece.icon class="size-4" />
						</span>
						<span class="min-w-0 flex-1">
							<span class="block text-sm font-semibold">{piece.title}</span>
							<span class="mt-1 block text-sm leading-6 text-muted-foreground">{piece.body}</span>
						</span>
						<ArrowRight
							class="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-lime-600 dark:group-hover:text-lime-400"
						/>
					</a>
				</li>
			{/each}
		</ul>
	</div>

	<div class="mt-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-6">
		<a
			href="/agents"
			class="group inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline decoration-lime-500/40 underline-offset-4 transition-colors hover:text-lime-600 dark:hover:text-lime-400"
		>
			Install the agent tools
			<ArrowRight class="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
		</a>

		<!-- Marks only, in the text color: a row of logos in five brand colors
		     would outshout the band. The name is the link's label. -->
		<div class="flex flex-wrap items-center gap-x-6 gap-y-3">
			<p
				id="works-with"
				class="font-mono text-[11px] uppercase tracking-[0.13em] text-muted-foreground"
			>
				Works with
			</p>
			<ul class="flex flex-wrap items-center gap-x-6 gap-y-3" aria-labelledby="works-with">
				{#each clients as client (client.id)}
					<li>
						<a
							href="/agents#mcp"
							title={client.name}
							aria-label={client.name}
							class="block text-muted-foreground/70 transition-colors hover:text-foreground"
						>
							<BrandIcon name={client.name} slug={client.slug} mono size="h-5 w-5" />
						</a>
					</li>
				{/each}
			</ul>
		</div>
	</div>
</Section>
