<script lang="ts">
	import { MetaTags } from 'svelte-meta-tags';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import Bot from 'lucide-svelte/icons/bot';
	import Sparkles from 'lucide-svelte/icons/sparkles';
	import Zap from 'lucide-svelte/icons/zap';
	import Blocks from 'lucide-svelte/icons/blocks';
	import Server from 'lucide-svelte/icons/server';
	import Section from '$lib/components/features/Section.svelte';
	import InlineCode from '$lib/components/features/InlineCode.svelte';
	import ExternalLink from '$lib/components/features/ExternalLink.svelte';
	import CodeBlock from '$lib/components/CodeBlock.svelte';
	import * as Tabs from '$lib/components/ui/tabs';
	import { skillGroups, skills } from '$lib/data/skills';

	let { data } = $props();

	const repo = 'https://github.com/vale-cli/agent-tools';

	// In the order the loop meets them: what runs on every edit, what the
	// assistant can call, what you ask for. All of it is free, which the lede
	// says once, so the chip says when each piece acts.
	const pieces = [
		{
			icon: Zap,
			title: 'Hooks',
			when: 'On every edit',
			href: '#hook',
			body: 'Lint each file the assistant writes and each commit it makes, and hand the alerts back in the same turn.'
		},
		{
			icon: Server,
			title: 'MCP server',
			when: 'When it asks',
			href: '#mcp',
			body: 'The engine as tools, built into Vale: the assistant lints a draft with your rules, and a rule it writes is compiled and stress-tested before it reaches your repository.'
		},
		{
			icon: Sparkles,
			title: 'Skills',
			when: 'When you ask',
			href: '#skills',
			body: `${skills.length} of them: one-prompt onboarding, style choices, rules from your style guide, a written guide, vocabularies, fixes, CI, and commit messages.`
		},
		{
			icon: Blocks,
			title: 'More plugins',
			when: 'Experimental',
			href: '#plugins',
			body: 'A setup pane beside the chat, Vale as tools the assistant calls directly, and the language server.'
		}
	];

	// The MCP server's tools, by which half of the loop they serve.
	const tools = [
		{
			title: 'Check the writing',
			note: 'With the rules your project already has.',
			tools: [
				{
					name: 'lint_text',
					does: 'Lints a draft, or a file, with the project’s own configuration.'
				},
				{ name: 'list_rules', does: 'Lists the rules that run on a file, with their levels.' },
				{
					name: 'explain_rule',
					does: 'Explains the rule an alert names: its message, link, file, and YAML.'
				},
				{ name: 'sync', does: 'Runs vale sync, installing the packages the configuration lists.' }
			]
		},
		{
			title: 'Check the rules',
			note: 'Before one the assistant wrote reaches your repository.',
			tools: [
				{ name: 'scaffold_rule', does: 'Starts from a rule that compiles, for any check type.' },
				{ name: 'diagnose_rule', does: 'Compiles a rule and reports the error with its position.' },
				{ name: 'test_rule', does: 'Runs a rule over inputs and says which it flagged.' },
				{ name: 'stress_rule', does: 'Finds the false positives the rule’s own examples miss.' },
				{
					name: 'diff_rule',
					does: 'Lists the alerts an edit adds and removes over your documents.'
				},
				{
					name: 'audit_style',
					does: 'Finds defects compiling doesn’t catch, and what each rule costs to run.'
				}
			]
		}
	];

	// Why a rule and not a paragraph in the prompt.
	const reasons = [
		{
			title: 'The same answer every time',
			body: 'A rule matches or it doesn’t. The same sentence gets the same alert in the assistant’s session, in your editor, and in CI, however long the conversation has run.'
		},
		{
			title: 'No model call',
			body: 'Vale runs on your machine and the checks say nothing when the text is clean, so checking every edit spends no tokens and adds nothing to the context but the alerts.'
		},
		{
			title: 'It reads the markup',
			body: 'Markdown, MDX, AsciiDoc, reStructuredText, and more are parsed, not pattern-matched, so a rule about prose leaves code blocks and URLs alone and can be aimed at headings, tables, or links.'
		},
		{
			title: 'Rules your team can review',
			body: 'Each rule is a short YAML file with a message and a level. A change to the house style is a pull request, not a prompt somebody edited.'
		}
	];

	// Where each client keeps a local MCP server.
	const clients = [
		{
			id: 'claude',
			name: 'Claude Code',
			snippet: 'mcpClaude' as const,
			note: 'The plugin registers it; without the plugin, run this from the project.'
		},
		{
			id: 'cursor',
			name: 'Cursor',
			snippet: 'mcpCursor' as const,
			note: 'In .cursor/mcp.json, in the project.'
		},
		{
			id: 'vscode',
			name: 'VS Code',
			snippet: 'mcpVscode' as const,
			note: 'In .mcp.json, at the workspace root.'
		},
		{
			id: 'codex',
			name: 'Codex',
			snippet: 'mcpCodex' as const,
			note: 'Or a [mcp_servers.vale] table in ~/.codex/config.toml.'
		},
		{
			id: 'gemini',
			name: 'Gemini CLI',
			snippet: 'mcpGemini' as const,
			note: 'From the project; it is saved to .gemini/settings.json.'
		}
	];

	const levels = [
		{ value: 'error', relays: 'Errors', note: 'The default.' },
		{ value: 'warning', relays: 'Errors and warnings', note: '' },
		{ value: 'suggestion', relays: 'Everything', note: '' }
	];

	// What the proposal leaves switched off, each a skill of its own.
	const options = [
		{ name: 'Blocking checks', detail: 'once the remaining errors are fixed' },
		{ name: 'One-click fixes', detail: 'suggested changes on pull requests' },
		{ name: 'Translated docs', detail: 'a section and a dictionary per language' },
		{ name: 'Code comments', detail: 'Go, Python, TypeScript, and about twenty more' },
		{ name: 'One spelling', detail: 'American, British, Australian, Canadian' },
		{ name: 'Commit messages', detail: 'the convention your history already follows' },
		{ name: 'Your style guide', detail: 'turned into tested rules' },
		{ name: 'A written guide', detail: 'generated from the configuration' }
	];

	const plugins = [
		{
			id: 'vale-onboard',
			title: 'The setup pane',
			body: 'The onboarding proposal, drawn beside the chat: a button per style package with its alert count, a button on each rule that makes it quieter, the unknown words to tick, and where Vale should run. Every press re-runs the preview, so the count is a real one. Apply hands the result to the assistant; nothing is written before that.',
			note: '/vale-checks opens the “where it runs” part alone in a repository that already has Vale.',
			snippet: 'pane' as const
		},
		{
			id: 'vale-tools',
			title: 'Vale as tools',
			body: 'Two tools the assistant calls with no shell command: lint, which checks a draft or a file against the project’s rules and returns each alert with the fix its rule carries, and test, which runs the cases beside the project’s own rules. Because lint takes text, a paragraph or a commit message can be checked before it is written.',
			note: 'Works on Windows without Git Bash. In the desktop app it adds “Check with Vale” and “Add to Vale vocabulary” to the right-click menu.',
			snippet: 'tools' as const
		},
		{
			id: 'vale-lsp',
			title: 'The language server',
			body: 'Connects Claude Code to vale-ls, so alerts arrive as diagnostics after an edit, the way a type error does for code. Errors only, matching the hook’s default.',
			note: 'An alternative to the edit hook: install one or the other, or every alert arrives twice. Needs vale-ls on your PATH.',
			snippet: 'lsp' as const
		}
	];

	const requirements = [
		{
			part: 'Hooks',
			needs:
				'The vale binary and any POSIX shell. On Windows that means Git Bash, which Git for Windows includes; without it the hooks do nothing and the skills do their scripted steps by hand.'
		},
		{
			part: 'MCP server',
			needs: 'Vale 3.31.0 or later. It runs on your machine, in the project, with no account.'
		},
		{
			part: 'Skills',
			needs:
				'The vale binary on PATH; onboard and setup install it if it is missing. fix, triage, and vocab read Vale’s JSON with jq. tune and from-guide test their rules with vale test, which needs Vale v3.24.0 or later.'
		},
		{
			part: 'More plugins',
			needs:
				'The vale binary. The pane needs a POSIX shell, the tools do not, and the language server needs vale-ls.'
		}
	];

	const description =
		'Vale for coding agents: hooks that lint what the assistant writes, an MCP server built into Vale, thirteen skills, and one-prompt onboarding.';
</script>

<MetaTags
	title="Agent tools — Vale"
	{description}
	canonical="https://vale.sh/agents"
	openGraph={{
		url: 'https://vale.sh/agents',
		title: 'Agent tools',
		description,
		images: [
			{
				url: 'https://vale.sh/media/og/agents.png',
				width: 1200,
				height: 630,
				alt: 'Your assistant writes the docs. Vale checks them.'
			}
		]
	}}
/>

{#snippet shot(src: string, width: number, height: number, alt: string, caption: string)}
	<figure>
		<img
			{src}
			{width}
			{height}
			loading="lazy"
			{alt}
			class="h-auto w-full rounded-xl border border-border"
		/>
		<figcaption class="mt-3 text-xs leading-5 text-muted-foreground">{caption}</figcaption>
	</figure>
{/snippet}

<article>
	<header class="border-b border-border">
		<div class="mx-auto max-w-4xl px-6 pb-14 pt-12 sm:pb-16 lg:px-8">
			<div class="flex items-center gap-3">
				<div
					class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-lime-500/20 bg-lime-500/10 text-lime-600 dark:text-lime-400"
				>
					<Bot class="h-5 w-5" />
				</div>
				<p
					class="font-mono text-[11px] font-medium uppercase tracking-[0.13em] text-lime-600 dark:text-lime-400"
				>
					Vale for agents
				</p>
			</div>

			<h1 class="mt-5 text-balance text-4xl font-medium tracking-[-0.03em] sm:text-5xl">
				Your assistant writes the docs. Something should check them.
			</h1>
			<p class="mt-6 text-pretty text-lg leading-8 text-foreground/85">
				A model writes plausible prose and plausible linter rules with equal confidence. Agent tools
				put Vale in the loop: it checks every file and commit the assistant writes, answers when the
				assistant asks, and is set up and shaped to how your team writes in one prompt. All of it is
				free and runs on your machine.
			</p>

			<CodeBlock html={data.html.install} code={data.code.install} class="mt-8" />
			<p class="mt-3 text-sm leading-relaxed text-muted-foreground">
				Type both in Claude Code. The second restarts the session, which registers the hooks and the
				skills. The plugin drives the
				<a
					href="https://docs.vale.sh/topics/installation"
					class="font-medium text-foreground underline decoration-lime-500/40 underline-offset-4"
					>Vale binary</a
				>
				and installs it if it is missing.
				<a
					href="https://docs.vale.sh/guides/agent-setup"
					class="font-medium text-foreground underline decoration-lime-500/40 underline-offset-4"
					>The setup guide</a
				>
				walks through the whole process, and a repository with no Vale yet starts with
				<a
					href="#onboard"
					class="font-medium text-foreground underline decoration-lime-500/40 underline-offset-4"
					>one prompt</a
				>.
			</p>

			<div class="mt-10 grid gap-4 sm:grid-cols-2">
				{#each pieces as piece (piece.title)}
					<a
						href={piece.href}
						class="group flex flex-col rounded-xl border border-border bg-card p-5 transition-colors hover:border-lime-500/40"
					>
						<div class="flex items-center justify-between gap-3">
							<span
								class="inline-flex rounded-lg bg-lime-500/10 p-2 text-lime-600 dark:text-lime-400"
							>
								<piece.icon class="size-5" />
							</span>
							<span
								class="rounded-md bg-muted px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground"
							>
								{piece.when}
							</span>
						</div>
						<h2 class="mt-4 font-semibold">{piece.title}</h2>
						<p class="mt-2 text-sm leading-6 text-muted-foreground">{piece.body}</p>
					</a>
				{/each}
			</div>
		</div>
	</header>

	<Section
		title="A style guide in the prompt is a request. A rule is a check."
		lede="You can paste the house style into the assistant’s instructions, and it will follow most of it, most of the time. Vale is what tells you, and the assistant, about the rest."
	>
		<div class="grid gap-x-10 gap-y-8 sm:grid-cols-2">
			{#each reasons as reason (reason.title)}
				<div>
					<h3 class="font-medium">{reason.title}</h3>
					<p class="mt-2 text-sm leading-6 text-foreground/85">{reason.body}</p>
				</div>
			{/each}
		</div>
	</Section>

	<div id="hook" class="scroll-mt-24">
		<Section
			title="The hooks"
			lede="Two checks that run on the assistant’s work, not yours: one when it writes a file, one when it makes a commit. Both are silent unless there is something to fix."
		>
			{@render shot(
				'/media/agents/hook.svg',
				812,
				763,
				'A Claude Code session. Asked to add a line about disk space to docs/install.md, the assistant makes the edit, says the Vale hook flagged the existing word whitelist on line 4, and makes a second edit replacing it with allowlist.',
				'A real session. The request was one line about disk space; the edit hook reported a house-style error already in the file, and the assistant fixed it in the same turn.'
			)}
			<p class="mt-8 text-sm leading-6 text-foreground/85">
				What the edit hook hands back, word for word:
			</p>
			<CodeBlock html={data.html.alert} class="mt-3" />

			<div class="mt-8 grid gap-8 sm:grid-cols-2">
				<div>
					<h3 class="font-medium">Silent unless there is something to fix</h3>
					<p class="mt-2 text-sm leading-6 text-foreground/85">
						No Vale binary, no configuration, a file Vale does not lint, or a clean run: the hook
						says nothing. It covers Markdown, MDX, AsciiDoc, reStructuredText, Org, and plain text,
						and source files too when your configuration has a section for them, so a typo in a doc
						comment is caught the same way.
					</p>
				</div>
				<div>
					<h3 class="font-medium">Anchored at the file's own configuration</h3>
					<p class="mt-2 text-sm leading-6 text-foreground/85">
						The hook walks up from the edited file to the nearest
						<InlineCode>.vale.ini</InlineCode> and runs Vale from there, so a section like
						<InlineCode>[docs/**/*.md]</InlineCode> matches wherever the session started. A configuration
						that fails to load is reported, not passed over.
					</p>
				</div>
			</div>

			<h3 class="mt-12 font-medium">Which alerts reach the assistant</h3>
			<p class="mt-2 max-w-2xl text-sm leading-6 text-foreground/85">
				Errors only, by default: a project's warnings and suggestions are advisory by its own
				choice. For a style whose rules are deliberately advisory, run
				<InlineCode>/plugin</InlineCode> and set
				<span class="font-medium">Alert level the edit hook reports</span>.
			</p>
			<div class="mt-5 overflow-x-auto rounded-xl border border-border">
				<table class="w-full text-left text-sm">
					<thead class="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
						<tr>
							<th class="px-4 py-2.5 font-medium">Value</th>
							<th class="px-4 py-2.5 font-medium">Relays</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-border">
						{#each levels as level (level.value)}
							<tr>
								<td class="px-4 py-2.5 font-mono">{level.value}</td>
								<td class="px-4 py-2.5">
									{level.relays}
									{#if level.note}<span class="text-muted-foreground"> · {level.note}</span>{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p class="mt-5 max-w-2xl text-sm leading-6 text-foreground/85">
				Vale's own <InlineCode>MinAlertLevel</InlineCode> decides what is reported at all, and this setting
				decides what is passed on, so raising it past <InlineCode>MinAlertLevel</InlineCode> gains nothing.
				To override it for one session:
			</p>
			<CodeBlock html={data.html.level} code={data.code.level} class="mt-3 max-w-2xl" />

			<h3 id="commit-hook" class="mt-12 scroll-mt-24 font-medium">Commit messages</h3>
			<div class="mt-2 grid items-start gap-8 sm:grid-cols-2">
				<p class="text-sm leading-6 text-foreground/85">
					The second hook runs after the assistant makes a commit. If your configuration has a
					<InlineCode>[COMMIT_EDITMSG]</InlineCode> section, it lints the message git just recorded and
					hands back any error-level alerts, with the instruction to amend if the commit has not been
					pushed. A project’s own commit-msg hook is installed per clone, and an assistant’s checkout
					usually has not run that setup; this gives its commits the same check. Without the section
					it does nothing. <InlineCode>/vale:commits</InlineCode> writes it.
				</p>
				<CodeBlock html={data.html.commits} />
			</div>

			<h3 class="mt-12 font-medium">Nothing happened</h3>
			<p class="mt-2 max-w-2xl text-sm leading-6 text-foreground/85">
				That is often correct. Ask for <InlineCode>/vale:doctor</InlineCode>, or check by hand; no
				error lines means the hook has nothing to say.
			</p>
			<CodeBlock html={data.html.check} code={data.code.check} class="mt-3 max-w-2xl" />
		</Section>
	</div>

	<div id="mcp" class="scroll-mt-24">
		<Section
			title="The MCP server"
			lede="The hooks tell the assistant what it got wrong after it wrote. The MCP server lets it ask first: Vale’s engine as tools it can call, built into the binary."
		>
			<div class="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
				<div class="text-sm leading-6 text-foreground/85">
					<p>
						<InlineCode>vale mcp</InlineCode> serves it over stdio in your project, reading your
						<InlineCode>.vale.ini</InlineCode> and styles from disk. It is part of Vale from 3.31.0,
						with no account and nothing hosted. Only <InlineCode>sync</InlineCode> writes files or uses
						the network; every other tool reads, and the assistant makes the edits itself.
					</p>
					<p class="mt-4 flex flex-wrap gap-x-5 gap-y-2">
						<a
							href="https://docs.vale.sh/guides/mcp"
							class="inline-flex items-center gap-1 font-medium text-lime-600 hover:underline dark:text-lime-400"
							>Setup and tools <ArrowRight class="size-3.5" /></a
						>
					</p>
				</div>
				<Tabs.Root value="claude">
					<Tabs.List class="h-auto flex-wrap justify-start">
						{#each clients as client (client.id)}
							<Tabs.Trigger value={client.id}>{client.name}</Tabs.Trigger>
						{/each}
					</Tabs.List>
					{#each clients as client (client.id)}
						<Tabs.Content value={client.id}>
							<CodeBlock html={data.html[client.snippet]} code={data.code[client.snippet]} />
							<p class="mt-3 text-xs leading-5 text-muted-foreground">{client.note}</p>
						</Tabs.Content>
					{/each}
				</Tabs.Root>
			</div>

			<h3 class="mt-12 font-medium">What the assistant gets back</h3>
			<p class="mt-2 max-w-2xl text-sm leading-6 text-foreground/85">
				Real results from a project with two house rules, cut to the fields an assistant acts on.
			</p>
			<div class="mt-5 grid items-start gap-8 lg:grid-cols-2">
				<div>
					<p class="text-sm leading-6 text-foreground/85">
						<InlineCode>lint_text</InlineCode> on a sentence it is about to write, “Simply add the host
						to the whitelist, then restart.”:
					</p>
					<CodeBlock html={data.html.mcpLint} class="mt-3" />
					<p class="mt-3 text-xs leading-5 text-muted-foreground">
						Each alert names its rule, so <InlineCode>explain_rule</InlineCode> can say why it exists.
						The rewrite, “Add the host to the allowlist, then restart.”, comes back with a count of 0.
					</p>
				</div>
				<div>
					<p class="text-sm leading-6 text-foreground/85">
						<InlineCode>diagnose_rule</InlineCode> on a rule it drafted with an unclosed group:
					</p>
					<CodeBlock html={data.html.mcpDiagnose} class="mt-3" />
					<p class="mt-5 text-sm leading-6 text-foreground/85">
						<InlineCode>test_rule</InlineCode> on the fixed rule, with “Just run the installer.” to flag
						and “That is a just decision.” to leave alone:
					</p>
					<CodeBlock html={data.html.mcpTest} class="mt-3" />
					<p class="mt-3 text-xs leading-5 text-muted-foreground">
						The second case fails: the rule flags the adjective too. The assistant learns that from
						the engine, before you learn it from a reader.
					</p>
				</div>
			</div>

			<h3 class="mt-12 font-medium">Where there are no hooks</h3>
			<div class="mt-2 grid items-start gap-8 sm:grid-cols-2">
				<p class="text-sm leading-6 text-foreground/85">
					The hooks are a Claude Code plugin. In any other client the MCP server does the same job
					once the assistant is told when to call it: put a line like this in
					<InlineCode>AGENTS.md</InlineCode>, or wherever your assistant reads its instructions.
				</p>
				<CodeBlock html={data.html.mcpRule} code={data.code.mcpRule} />
			</div>

			<div class="mt-12 grid gap-10 sm:grid-cols-2">
				{#each tools as group (group.title)}
					<div>
						<h3 class="font-medium">{group.title}</h3>
						<p class="mt-1 text-sm leading-6 text-muted-foreground">{group.note}</p>
						<dl class="mt-4 divide-y divide-border rounded-2xl border border-border bg-card">
							{#each group.tools as tool (tool.name)}
								<div class="px-5 py-3.5">
									<dt class="font-mono text-sm font-semibold">{tool.name}</dt>
									<dd class="mt-1 text-sm leading-relaxed text-foreground/85">{tool.does}</dd>
								</div>
							{/each}
						</dl>
					</div>
				{/each}
			</div>
		</Section>
	</div>

	<div id="onboard" class="scroll-mt-24">
		<Section
			title="Set up in one prompt"
			lede="In a repository that has prose and no Vale yet, one skill does the whole job: not a configuration and two thousand alerts, but a baseline the team can keep."
		>
			<CodeBlock html={data.html.onboard} code={data.code.onboard} class="max-w-2xl" />

			<div class="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
				{@render shot(
					'/media/agents/onboard-proposal.png',
					1372,
					1978,
					'The onboarding proposal as text: a table showing 427 alerts on the first run and 353 with the baseline, three findings in named files, the package, path, vocabulary and unlinted front matter, five style choices with their evidence, the CI change, the five errors that remain, and a list of seven options that are not included.',
					'The proposal an assistant produced for Vale’s own documentation site, before anything was written.'
				)}
				<div class="text-sm leading-6 text-foreground/85">
					<h3 class="font-medium text-foreground">Look, draft, one yes, apply</h3>
					<ol class="mt-3 list-decimal space-y-3 pl-5">
						<li>
							It surveys the repository: where the prose is, translated docs, source code, a written
							style guide, existing CI.
						</li>
						<li>
							It tries the style packages against your docs in a temp directory and takes the
							quieter one.
						</li>
						<li>
							It drafts a vocabulary, a decision for each rule that would block, and your style
							choices, read from how the docs are written today.
						</li>
						<li>
							It shows one proposal: what it found in named files, the before and after counts, and
							where Vale will run.
						</li>
						<li>
							On a yes, it applies all of it and opens a pull request whose description is the
							proposal, so the team reviews what you did.
						</li>
					</ol>
					<p class="mt-5">
						A word list kept for cspell or another spell checker is carried over into the
						vocabulary. CI starts advisory and looks only at the lines a pull request adds, so the
						backlog lands on nobody.
					</p>
				</div>
			</div>

			<h3 class="mt-12 font-medium">Everything else is offered, not switched on</h3>
			<p class="mt-2 max-w-2xl text-sm leading-6 text-foreground/85">
				The baseline is the smallest useful one: English prose, one package, advisory CI. The rest
				is listed in the proposal with one fact from your repository, and each is a separate yes.
			</p>
			<ul class="mt-5 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
				{#each options as option (option.name)}
					<li class="flex gap-2 border-b border-border/60 py-2">
						<span class="font-medium">{option.name}</span>
						<span class="text-muted-foreground">{option.detail}</span>
					</li>
				{/each}
			</ul>

			<div class="mt-12">
				{@render shot(
					'/media/agents/preview.png',
					1438,
					1434,
					'Terminal output of the preview script. Microsoft reports 427 alerts and Google 598 on 57 files. For Microsoft it then lists the busiest rules and, for each error-level rule, one real alert with its file and line.',
					'Behind the proposal is a script that tries each package against your docs and shows a real alert from your own files for every rule that would block. It needs only Vale and writes nothing to the repository.'
				)}
			</div>
		</Section>
	</div>

	<div id="skills" class="scroll-mt-24">
		<Section
			title="{skills.length} skills"
			lede="Ask in your own words and the assistant reaches for the one that fits, or call it by name. Each checks its prerequisites before touching anything, and one that cannot run Vale says so instead of improvising."
		>
			<div class="space-y-10">
				{#each skillGroups as group (group.title)}
					<div>
						<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
							<h3 class="font-medium">{group.title}</h3>
							<p class="text-sm text-muted-foreground">{group.note}</p>
						</div>
						<ul class="mt-4 divide-y divide-border rounded-2xl border border-border bg-card">
							{#each group.skills as skill (skill.name)}
								<li
									id="skill-{skill.name}"
									class="grid scroll-mt-24 gap-x-6 gap-y-1 px-5 py-4 sm:grid-cols-[10.5rem_1fr]"
								>
									<div>
										<a
											href={skill.path}
											target="_blank"
											rel="noreferrer"
											class="font-mono text-sm font-semibold hover:text-lime-600 dark:hover:text-lime-400"
											><span class="text-muted-foreground">/vale:</span>{skill.name}</a
										>
										<p class="mt-1 text-xs leading-5 text-muted-foreground">“{skill.ask}”</p>
									</div>
									<div>
										<p class="text-sm leading-relaxed">{skill.summary}</p>
										<p class="mt-1 text-sm leading-relaxed text-muted-foreground">{skill.guard}</p>
									</div>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>

			<h3 class="mt-14 font-medium">A style guide, in both directions</h3>
			<div class="mt-4 grid gap-8 text-sm leading-6 text-foreground/85 sm:grid-cols-2">
				<p>
					<span class="font-medium text-foreground">From a guide to rules.</span>
					<InlineCode>/vale:from-guide</InlineCode> reads your written guide and sorts every statement:
					already covered by a package, a rule to write, a vocabulary entry, or not checkable. Each new
					rule links to its section and takes its tests from the guide’s own do and don’t examples. “Be
					warm” is reported as needing a person, not approximated.
				</p>
				<p>
					<span class="font-medium text-foreground">From rules to a guide.</span>
					<InlineCode>/vale:write-guide</InlineCode> writes the page a new contributor can read: what
					blocks a merge, the style choices and why, the words you use. The rule table is read from the
					configuration by a script and sits between markers, so it can be regenerated without touching
					the prose.
				</p>
			</div>

			<div class="mt-12 grid items-start gap-8 lg:grid-cols-2">
				{@render shot(
					'/media/agents/doctor.png',
					1892,
					598,
					'Terminal output of the doctor script: nine checks, two marked FAIL because the Microsoft style named in the configuration is not on disk, with "vale sync" given as the fix.',
					'/vale:doctor on a fresh clone where the styles were never synced, the most common reason Vale “stops working”.'
				)}
				{@render shot(
					'/media/agents/commits.png',
					1778,
					682,
					'Terminal output of the history script: of the last 20 commits, 19 fail Conventional Commits and 3 fail the "seven rules", so it names SevenRules as the closest convention.',
					'/vale:commits scoring a repository’s own history before suggesting a convention.'
				)}
			</div>

			<p class="mt-8 text-sm leading-relaxed text-muted-foreground">
				Type <InlineCode>/vale:</InlineCode> and all {skills.length} should complete. The
				<a
					href="/skills"
					class="font-medium text-foreground underline decoration-lime-500/40 underline-offset-4"
					>skills page</a
				> has the options for assistants other than Claude Code.
			</p>
		</Section>
	</div>

	<div id="plugins" class="scroll-mt-24">
		<Section
			title="More plugins"
			lede="Three more plugins come from the same marketplace. Each is experimental and installs on its own, beside the main one."
		>
			<div class="space-y-10">
				{#each plugins as plugin (plugin.id)}
					<div
						id={plugin.id}
						class="grid scroll-mt-24 items-start gap-x-8 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]"
					>
						<div>
							<h3 class="font-medium">
								{plugin.title}
								<span class="ml-2 font-mono text-xs font-normal text-muted-foreground"
									>{plugin.id}</span
								>
							</h3>
							<p class="mt-2 text-sm leading-6 text-foreground/85">{plugin.body}</p>
							<p class="mt-2 text-sm leading-6 text-muted-foreground">{plugin.note}</p>
						</div>
						<CodeBlock html={data.html[plugin.snippet]} code={data.code[plugin.snippet]} />
					</div>
				{/each}
			</div>

			<div class="mt-12">
				{@render shot(
					'/media/agents/lint-tool.png',
					1804,
					640,
					'What the lint tool returns for one sentence: six alerts, each with its position, severity, rule and message, and for four of them the exact replacement to make.',
					'What the lint tool returns for one sentence: each alert with its position, level, rule, and message, and the replacement where the rule carries one.'
				)}
			</div>
		</Section>
	</div>

	<Section title="What each piece needs">
		<dl class="divide-y divide-border rounded-2xl border border-border bg-card">
			{#each requirements as row (row.part)}
				<div class="grid gap-x-6 gap-y-1 px-5 py-4 sm:grid-cols-[8.5rem_1fr]">
					<dt class="text-sm font-semibold">{row.part}</dt>
					<dd class="text-sm leading-relaxed text-foreground/85">{row.needs}</dd>
				</div>
			{/each}
		</dl>
		<p class="mt-5 max-w-2xl text-sm leading-6 text-foreground/85">
			The pieces are independent: a missing one is quiet and the others keep working. All of them
			run Vale on your machine, against your files.
		</p>
	</Section>

	<section class="py-14 sm:py-16">
		<div class="mx-auto max-w-4xl px-6 lg:px-8">
			<h2 class="text-2xl font-medium tracking-tight sm:text-3xl">Other assistants</h2>
			<p class="mt-4 max-w-2xl text-pretty leading-7 text-foreground/85">
				<InlineCode>skills/</InlineCode> in
				<ExternalLink href={repo}>vale-cli/agent-tools</ExternalLink> is a plain skills directory. Copy
				the folders you want to wherever your assistant reads them, such as
				<InlineCode>.claude/skills/</InlineCode> or <InlineCode>.cursor/skills/</InlineCode>. Any
				coding agent that can run a shell can do the onboarding from one prompt:
			</p>
			<CodeBlock html={data.html.clone} code={data.code.clone} class="mt-5 max-w-2xl" />
			<p class="mt-5 max-w-2xl text-pretty leading-7 text-foreground/85">
				For one with no skill support, hand it
				<a
					href="/AGENTS.md"
					class="font-medium text-foreground underline decoration-lime-500 decoration-2 underline-offset-4"
					>AGENTS.md</a
				>, which covers the same ground as prose.
			</p>

			<h3 class="mt-10 font-medium">And the ones that run somewhere else</h3>
			<p class="mt-2 max-w-2xl text-pretty leading-7 text-foreground/85">
				An agent that opens a pull request from a machine you never see has none of this installed.
				CI is where its work meets the same rules: <InlineCode>/vale:ci</InlineCode> adds the check,
				which can start advisory and report only the lines a pull request adds.
			</p>
		</div>
	</section>
</article>
