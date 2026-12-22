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
			body: 'Check your agent’s edits and commits automatically.'
		},
		{
			title: 'MCP server',
			href: '/agents#mcp',
			body: 'Let your agent lint a draft or test a new rule.'
		},
		{
			title: 'Skills',
			href: '/agents#skills',
			body: 'Set up Vale, create custom rules, and fix alerts from a prompt.'
		}
	];
</script>

<Section
	editorial
	tone="dark"
	layout="stack"
	id="agents"
	title="Enforce your style on what an agent writes"
	lede="Vale checks each file your agent writes against your own style guide (entirely offline), and returns any alerts for it to fix."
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
					class="p-4 font-mono text-[13px] leading-[1.75]"
					role="img"
					aria-label="The edit hook at work. The agent edits docs/install.md, Vale reports a House.Terms error on line 4, use allowlist instead of whitelist, the agent edits the file again, and the hook has nothing left to report."
				>
					<div>
						<span class="text-lime-400">agent</span> › Edit docs/install.md
					</div>
					<div class="mt-2 text-muted-foreground">
						Vale reports 1 alert(s) at error level or above in this file:
					</div>
					<div class="pl-4 text-red-400">
						line 4: House.Terms [error] — Use 'allowlist' instead of 'whitelist'.
					</div>
					<div class="mt-2">
						<span class="text-lime-400">agent</span> › Edit docs/install.md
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
						class="group flex items-start gap-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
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

	<div class="mt-8">
		<a
			href="/agents"
			class="group inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline decoration-lime-500/40 underline-offset-4 transition-colors hover:text-lime-600 dark:hover:text-lime-400"
		>
			Learn more about our agent tools
			<ArrowRight class="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
		</a>
	</div>
</Section>
