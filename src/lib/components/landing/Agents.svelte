<script lang="ts">
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import Section from './Section.svelte';
	import TermWindow from '$lib/components/term/TermWindow.svelte';

	// The landing page's summary of /agents, in the order the loop meets the
	// pieces.
	const pieces = [
		{
			title: 'Hooks',
			href: '/agents#hook',
			body: 'Lint each file the assistant writes and each commit it makes, and hand the alerts back in the same turn.'
		},
		{
			title: 'MCP server',
			href: '/agents#mcp',
			body: 'Vale includes an MCP server that exposes its engine as tools. The assistant lints a draft with your rules, and a rule it writes is compiled and tested before you see it.'
		},
		{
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
					<div class="whitespace-normal pl-4 text-red-400">
						line 4: House.Terms [error] — Use 'allowlist' instead of 'whitelist'.
					</div>
					<div class="mt-2">
						<span class="text-lime-400">assistant</span> › Edit docs/install.md
					</div>
					<div class="text-muted-foreground/70">&nbsp;&nbsp;↳ no output (nothing left to fix)</div>
				</div>
			</TermWindow>
		</div>

		<ul class="divide-y divide-border border-y border-border">
			{#each pieces as piece (piece.title)}
				<li>
					<a
						href={piece.href}
						class="group flex items-start gap-4 py-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
					>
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
	</div>
</Section>
