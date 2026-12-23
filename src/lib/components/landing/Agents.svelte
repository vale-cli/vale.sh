<script lang="ts">
	import Section from './Section.svelte';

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
	layout="stack"
	id="agents"
	title="Enforce your style on what an agent writes"
	lede="Vale checks each file your agent writes against your own style guide (entirely offline), and returns any alerts for it to fix."
>
	<!-- One block of the brand color, beside the hook at work. -->
	<div class="grid dark:border dark:border-border lg:grid-cols-2">
		<div class="flex flex-col bg-primary p-6 text-primary-foreground sm:p-8">
			<ul class="space-y-5">
				{#each pieces as piece (piece.title)}
					<li>
						<a
							href={piece.href}
							class="group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground"
						>
							<span
								class="text-lg font-semibold underline decoration-primary-foreground/40 underline-offset-4 transition-colors group-hover:decoration-primary-foreground"
								>{piece.title}</span
							>
							<span class="mt-1 block text-[15px] leading-6">{piece.body}</span>
						</a>
					</li>
				{/each}
			</ul>
			<a
				href="/agents"
				class="mt-8 self-start text-[15px] font-semibold underline decoration-primary-foreground/40 underline-offset-4 transition-colors hover:decoration-primary-foreground"
			>
				Learn more about our agent tools
			</a>
		</div>

		<!--
			The hook's own wording, from the run pictured on /agents. A clean file
			gets no output at all, which is why the last line is a note and not a
			check mark.
		-->
		<div class="dark flex min-w-0 items-center bg-[hsl(90_20%_7%)] text-foreground">
			<div class="min-w-0">
				<div
					class="p-6 font-mono text-[13px] leading-[1.75] sm:p-8"
					role="img"
					aria-label="The edit hook at work. The agent edits docs/install.md, Vale reports a House.Terms error on line 4, use allowlist instead of whitelist, the agent edits the file again, and the hook has nothing left to report."
				>
					<div>
						<span class="text-lime-600 dark:text-lime-400">agent</span> › Edit docs/install.md
					</div>
					<div class="mt-2 text-muted-foreground">
						Vale reports 1 alert(s) at error level or above in this file:
					</div>
					<div class="pl-4 text-red-600 dark:text-red-400">
						line 4: House.Terms [error] — Use 'allowlist' instead of 'whitelist'.
					</div>
					<div class="mt-2">
						<span class="text-lime-600 dark:text-lime-400">agent</span> › Edit docs/install.md
					</div>
					<div class="text-muted-foreground/70">&nbsp;&nbsp;↳ no output (nothing left to fix)</div>
				</div>
			</div>
		</div>
	</div>
</Section>
