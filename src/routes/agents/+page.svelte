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
	import Shell from '$lib/components/term/Shell.svelte';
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
			body: 'The engine as tools, built into the binary. The assistant lints a draft with your rules, and a rule it writes is compiled and stress-tested before it’s added to your repository.'
		},
		{
			icon: Sparkles,
			title: 'Skills',
			when: 'When you ask',
			href: '#skills',
			body: `${skills.length} skills, from one-prompt onboarding to CI. Others cover style choices, rules from your style guide, a written guide, vocabularies, fixes, and commit messages.`
		},
		{
			icon: Blocks,
			title: 'More plugins',
			when: 'Experimental',
			href: '#plugins',
			body: 'A setup pane beside the chat, Vale as tools the assistant calls directly, and the language server.'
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
			body: 'Vale runs on your machine, and the checks print nothing when the text is clean. Checking each edit doesn’t use tokens, and the alerts are all it adds to the context.'
		},
		{
			title: 'It reads the markup',
			body: 'Markdown, MDX, AsciiDoc, reStructuredText, and more are parsed, not pattern-matched, so a rule about prose leaves code blocks and URLs alone and can be aimed at headings, tables, or links.'
		},
		{
			title: 'Rules your team can review',
			body: 'Each rule is a short YAML file with a message and a level. You change the rules in a pull request, where the team can review the change.'
		}
	];

	// Where each client keeps a local MCP server.
	const clients = [
		{
			id: 'claude',
			name: 'Claude Code',
			snippet: 'mcpClaude' as const,
			shell: true,
			note: 'The plugin registers it; without the plugin, run this from the project.'
		},
		{
			id: 'cursor',
			name: 'Cursor',
			snippet: 'mcpCursor' as const,
			shell: false,
			note: 'In .cursor/mcp.json, in the project.'
		},
		{
			id: 'vscode',
			name: 'VS Code',
			snippet: 'mcpVscode' as const,
			shell: false,
			note: 'In .mcp.json, at the workspace root.'
		},
		{
			id: 'codex',
			name: 'Codex',
			snippet: 'mcpCodex' as const,
			shell: true,
			note: 'Or a [mcp_servers.vale] table in ~/.codex/config.toml.'
		},
		{
			id: 'gemini',
			name: 'Gemini CLI',
			snippet: 'mcpGemini' as const,
			shell: true,
			note: 'Run it from the project. It’s saved to .gemini/settings.json.'
		}
	];

	const plugins = [
		{
			id: 'vale-onboard',
			title: 'The setup pane',
			body: 'The onboarding proposal drawn beside the chat, with a button per package and per rule. Every press re-runs the preview, and nothing is written before Apply.'
		},
		{
			id: 'vale-tools',
			title: 'Vale as tools',
			body: 'Lint and test as tools the assistant calls with no shell command, so it works on Windows without Git Bash.'
		},
		{
			id: 'vale-lsp',
			title: 'The language server',
			body: 'Alerts arrive as diagnostics after an edit, the way a type error does. It’s an alternative to the edit hook. Install one or the other.'
		}
	];

	const description =
		'Vale for coding agents: hooks that lint what the assistant writes and an MCP server built into Vale, plus thirteen skills that include one-prompt onboarding.';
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
				A model writes plausible prose and plausible linter rules with equal confidence. With the
				agent tools, Vale checks each file and commit the assistant writes, and the assistant can
				call Vale before it writes. One prompt sets Vale up for how your team writes. It’s all free
				and runs on your machine.
			</p>

			<CodeBlock html={data.html.install} code={data.code.install} class="mt-8" />
			<p class="mt-3 text-sm leading-relaxed text-muted-foreground">
				Type both in Claude Code. The second restarts the session, which registers the hooks and the
				skills. The plugin runs the
				<a
					href="https://docs.vale.sh/topics/installation"
					class="font-medium text-foreground underline decoration-lime-500/40 underline-offset-4"
					>Vale binary</a
				>
				and installs it if it’s missing.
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
		lede="An assistant follows most of a style guide pasted into its instructions, most of the time. Vale reports the rest to you and to the assistant."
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
			lede="One hook checks each file the assistant writes, and the other checks each commit it makes. Your own edits aren’t checked, and both hooks print nothing unless there’s something to fix."
		>
			{@render shot(
				'/media/agents/hook.svg',
				812,
				763,
				'A Claude Code session. Asked to add a line about disk space to docs/install.md, the assistant makes the edit and reports that the Vale hook flagged the existing word whitelist on line 4. A second edit replaces it with allowlist.',
				'A real session. The request was one line about disk space. The edit hook reported an error against the project’s style that was already in the file, and the assistant fixed it in the same turn.'
			)}
			<p class="mt-8 text-sm leading-6 text-foreground/85">
				The edit hook returns this to the assistant, word for word:
			</p>
			<CodeBlock html={data.html.alert} class="mt-3" />

			<div class="mt-8 grid gap-8 sm:grid-cols-2">
				<div>
					<h3 class="font-medium">Silent unless there’s something to fix</h3>
					<p class="mt-2 text-sm leading-6 text-foreground/85">
						The hook prints nothing when Vale isn’t installed, when there’s no configuration, when
						Vale doesn’t lint the file, or when the run is clean. It covers Markdown, MDX, AsciiDoc,
						reStructuredText, Org, and plain text, and source files too when your configuration has
						a section for them, so a typo in a doc comment is caught the same way.
					</p>
				</div>
				<div>
					<h3 class="font-medium">Anchored at the file's own configuration</h3>
					<p class="mt-2 text-sm leading-6 text-foreground/85">
						The hook walks up from the edited file to the nearest
						<InlineCode>.vale.ini</InlineCode> and runs Vale from there. A section like
						<InlineCode>[docs/**/*.md]</InlineCode> then matches wherever the session started. A configuration
						that fails to load is reported, not passed over.
					</p>
				</div>
			</div>

			<p class="mt-8 max-w-2xl text-sm leading-6 text-foreground/85">
				By default, the hook reports errors only (a project's warnings and suggestions are advisory
				by its own choice). The second hook does the same for commit messages, in a repository whose
				configuration has a <InlineCode>[COMMIT_EDITMSG]</InlineCode> section.
				<a
					href="https://docs.vale.sh/guides/agent-setup#5-let-the-hooks-check-the-assistant"
					class="font-medium text-foreground underline decoration-lime-500/40 underline-offset-4"
					>The setup guide</a
				>
				has the alert levels, the commit hook, and what to check when a hook is quiet.
			</p>
		</Section>
	</div>

	<div id="mcp" class="scroll-mt-24">
		<Section
			title="The MCP server"
			lede="The hooks tell the assistant what it got wrong after it wrote. The MCP server lets it ask first. It gives the assistant Vale’s engine as tools it can call, built into the binary."
		>
			<div class="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
				<div class="text-sm leading-6 text-foreground/85">
					<p>
						<InlineCode>vale mcp</InlineCode> serves it over stdio in your project, reading your
						<InlineCode>.vale.ini</InlineCode> and styles from disk. It’s part of Vale from 3.31.0, with
						no account and nothing hosted. Only <InlineCode>sync</InlineCode> writes files or uses the
						network; every other tool reads, and the assistant makes the edits itself.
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
							{#if client.shell}
								<Shell code={data.code[client.snippet]} html={data.html[client.snippet]} />
							{:else}
								<CodeBlock html={data.html[client.snippet]} code={data.code[client.snippet]} />
							{/if}
							<p class="mt-3 text-xs leading-5 text-muted-foreground">{client.note}</p>
						</Tabs.Content>
					{/each}
				</Tabs.Root>
			</div>

			<h3 class="mt-12 font-medium">Example results</h3>
			<p class="mt-2 max-w-2xl text-sm leading-6 text-foreground/85">
				Real results from a project with two of its own rules, cut to the fields an assistant acts
				on.
			</p>
			<div class="mt-5 grid items-start gap-8 lg:grid-cols-2">
				<div>
					<p class="text-sm leading-6 text-foreground/85">
						<InlineCode>lint_text</InlineCode> on a sentence it’s about to write, “Simply add the host
						to the whitelist, then restart.”:
					</p>
					<CodeBlock html={data.html.mcpLint} class="mt-3" />
					<p class="mt-3 text-xs leading-5 text-muted-foreground">
						Each alert includes its rule’s name. Pass that name to <InlineCode
							>explain_rule</InlineCode
						>
						to see why the rule exists. The rewrite, “Add the host to the allowlist, then restart.”,
						comes back with a count of 0.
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
						The second case fails because the rule flags the adjective too. The engine reports this
						to the assistant before a reader reports it to you.
					</p>
				</div>
			</div>

			<h3 class="mt-12 font-medium">Where there are no hooks</h3>
			<div class="mt-2 grid items-start gap-8 sm:grid-cols-2">
				<p class="text-sm leading-6 text-foreground/85">
					The hooks are a Claude Code plugin. In any other client the MCP server does the same job
					once the assistant is told when to call it. Put a line like this in
					<InlineCode>AGENTS.md</InlineCode>, or wherever your assistant reads its instructions.
				</p>
				<CodeBlock html={data.html.mcpRule} code={data.code.mcpRule} />
			</div>

			<p class="mt-10 max-w-2xl text-sm leading-6 text-foreground/85">
				There are ten tools. <InlineCode>lint_text</InlineCode>,
				<InlineCode>list_rules</InlineCode>, <InlineCode>explain_rule</InlineCode>, and
				<InlineCode>sync</InlineCode> check the writing. The other six check the rules, from a starter
				that compiles to what an edit changes over your documents.
				<a
					href="https://docs.vale.sh/guides/mcp#tools"
					class="font-medium text-foreground underline decoration-lime-500/40 underline-offset-4"
					>The MCP guide</a
				> lists them all.
			</p>
		</Section>
	</div>

	<div id="onboard" class="scroll-mt-24">
		<Section
			title="Set up in one prompt"
			lede="In a repository that has prose and no Vale yet, one skill does the whole job and sets up a baseline the team can keep."
		>
			<CodeBlock html={data.html.onboard} code={data.code.onboard} class="max-w-2xl" />

			<div class="mt-8 grid items-start gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
				{@render shot(
					'/media/agents/onboard-proposal.png',
					1372,
					1978,
					'The onboarding proposal. A table gives 427 alerts on the first run and 353 with the baseline. The proposal then lists three findings in named files, the package, path, vocabulary and unlinted front matter, five style choices with their evidence, the CI change, the five errors that remain, and seven options that are not included.',
					'The proposal an assistant produced for Vale’s own documentation site, before anything was written.'
				)}
				<div class="text-sm leading-6 text-foreground/85">
					<h3 class="font-medium text-foreground">Look, draft, one yes, apply</h3>
					<ol class="mt-3 list-decimal space-y-3 pl-5">
						<li>
							It looks for where the prose is, translated docs, source code, a written style guide,
							and existing CI.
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
							It shows one proposal with the before and after counts and what it found in named
							files. The proposal also says where Vale will run.
						</li>
						<li>
							On a yes, it applies all of it and opens a pull request. The proposal is the pull
							request description, and the team reviews what you did from it.
						</li>
					</ol>
					<p class="mt-5">
						A word list kept for cspell or another spell checker is carried over into the
						vocabulary. CI starts advisory and looks only at the lines a pull request adds. Existing
						alerts don’t block anyone’s pull request.
					</p>
				</div>
			</div>
		</Section>
	</div>

	<div id="skills" class="scroll-mt-24">
		<Section
			title="{skills.length} skills"
			lede="Ask in your own words and the assistant picks the skill that fits, or call one by name. Each checks its prerequisites before touching anything, and one that can’t run Vale says so instead of improvising."
		>
			<dl class="divide-y divide-border rounded-2xl border border-border bg-card">
				{#each skillGroups as group (group.title)}
					<div class="grid gap-x-6 gap-y-2 px-5 py-4 sm:grid-cols-[11rem_1fr]">
						<dt>
							<p class="text-sm font-semibold">{group.title}</p>
							<p class="mt-1 text-xs leading-5 text-muted-foreground">{group.note}</p>
						</dt>
						<dd class="flex flex-wrap content-start gap-2">
							{#each group.skills as skill (skill.name)}
								<a
									id="skill-{skill.name}"
									href={skill.path}
									target="_blank"
									rel="noreferrer"
									title={skill.summary}
									class="scroll-mt-24 rounded-md border border-border px-2 py-1 font-mono text-xs font-semibold transition-colors hover:border-lime-500/40 hover:text-lime-600 dark:hover:text-lime-400"
									><span class="text-muted-foreground">/vale:</span>{skill.name}</a
								>
							{/each}
						</dd>
					</div>
				{/each}
			</dl>

			<h3 class="mt-14 font-medium">A style guide, in both directions</h3>
			<div class="mt-4 grid gap-8 text-sm leading-6 text-foreground/85 sm:grid-cols-2">
				<p>
					<span class="font-medium text-foreground">From a guide to rules.</span>
					<InlineCode>/vale:from-guide</InlineCode> reads your written guide and sorts each statement
					by whether a package already covers it, it needs a rule or a vocabulary entry, or it can’t
					be checked. Each new rule links to its section and takes its tests from the guide’s own do
					and don’t examples. “Be warm” is reported as needing a person, not approximated.
				</p>
				<p>
					<span class="font-medium text-foreground">From rules to a guide.</span>
					<InlineCode>/vale:write-guide</InlineCode> writes the page a new contributor can read. It explains
					what blocks a merge and why each style choice was made, and lists the words you use. The rule
					table is read from the configuration by a script and goes between markers. The script can regenerate
					it without touching the prose.
				</p>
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
			<dl class="divide-y divide-border rounded-2xl border border-border bg-card">
				{#each plugins as plugin (plugin.id)}
					<div
						id={plugin.id}
						class="grid scroll-mt-24 gap-x-6 gap-y-1 px-5 py-4 sm:grid-cols-[11rem_1fr]"
					>
						<dt>
							<p class="text-sm font-semibold">{plugin.title}</p>
							<p class="mt-1 font-mono text-xs text-muted-foreground">{plugin.id}</p>
						</dt>
						<dd class="text-sm leading-relaxed text-foreground/85">{plugin.body}</dd>
					</div>
				{/each}
			</dl>
			<p class="mt-5 max-w-2xl text-sm leading-6 text-foreground/85">
				<a
					href="https://docs.vale.sh/guides/agent-setup#more-plugins"
					class="font-medium text-foreground underline decoration-lime-500/40 underline-offset-4"
					>The setup guide</a
				>
				has the install command for each.
			</p>
		</Section>
	</div>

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
				>, which gives the same instructions in prose.
			</p>

			<h3 class="mt-10 font-medium">And the ones that run somewhere else</h3>
			<p class="mt-2 max-w-2xl text-pretty leading-7 text-foreground/85">
				An agent that opens a pull request from a machine you never see has none of this installed.
				CI checks its work against the same rules. <InlineCode>/vale:ci</InlineCode> adds the check,
				which can start advisory and report only the lines a pull request adds.
			</p>
		</div>
	</section>
</article>
