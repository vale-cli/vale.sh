<script lang="ts">
	import { onMount } from 'svelte';
	import FolderUp from 'lucide-svelte/icons/folder-up';
	import FileArchive from 'lucide-svelte/icons/file-archive';
	import ExternalLink from 'lucide-svelte/icons/external-link';
	import Bot from 'lucide-svelte/icons/bot';
	import Copy from 'lucide-svelte/icons/copy';
	import Check from 'lucide-svelte/icons/check';
	import packages from '$lib/data/packages.json';
	import ToolPage from '$lib/components/tools/ToolPage.svelte';
	import { tool } from '$lib/tools';
	import { audit, readable, type Audit, type Finding, type Subject } from '$lib/tools/audit';

	// Only a package with rules has an archive staged for the browser.
	const choices = packages.filter((p) => p.rules.length).map((p) => p.name);

	let chosen = $state('');
	let subject = $state('');
	let running = $state(false);
	let failure = $state('');
	let result = $state<Audit | null>(null);
	let kind = $state<'all' | Finding['kind']>('all');
	// A large style can have hundreds of findings of one kind.
	const FIRST = 25;
	let open = $state<Record<string, boolean>>({});

	// The last style audited, kept so a sample can be timed over it.
	let last: Subject | null = null;
	let sample = $state('');
	let format = $state('md');
	const SLOWEST = 15;
	// An earlier copy of the style, to compare with over the sample.
	let baseline = $state<Subject['baseline'] | null>(null);
	let baselineName = $state('');
	let baselinePick = $state('');

	async function run(name: string, what: Subject) {
		last = what;
		subject = name;
		running = true;
		failure = '';
		result = null;
		kind = 'all';
		open = {};
		try {
			result = await audit(what);
		} catch (err) {
			failure = err instanceof Error ? err.message : String(err);
		} finally {
			running = false;
		}
	}

	function time() {
		if (!last || !sample.trim()) return;
		const { sample: _, baseline: __, ...style } = last;
		void run(subject, {
			...style,
			sample: { text: sample, format },
			...(baseline ? { baseline } : {})
		});
	}

	function baselinePackage() {
		if (!baselinePick) return;
		baseline = { packages: [`/wasm/packages/${baselinePick}.zip`] };
		baselineName = `${baselinePick}, as published`;
	}

	async function baselineFolder(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const picked = Array.from(input.files ?? []);
		input.value = '';
		const files = await Promise.all(
			picked
				.filter((f) => readable(f.name) && f.size < 5 << 20)
				.map(async (f) => ({ path: f.webkitRelativePath || f.name, text: await f.text() }))
		);
		if (!files.length) return;
		baseline = { files };
		baselineName = files[0].path.split('/')[0];
		baselinePick = '';
	}

	// What to hand an agent: the tools to use, the order to work in, and the
	// findings this audit made. The agent runs the audit again itself, so the
	// list is a start, not the source of truth.
	const AGENT_LIST = 20;
	const prompt = $derived.by(() => {
		if (!result) return '';
		const style = result.findings.find((f) => f.rule.includes('.'))?.rule.split('.')[0];
		const fixable = result.findings.filter((f) => f.kind === 'upgrade' || f.kind === 'correctness');
		const lines = fixable.slice(0, AGENT_LIST).map((f) => {
			const who = f.rule || `${f.rules?.length} rules (${f.rules?.slice(0, 3).join(', ')}, …)`;
			return `- ${who}: ${f.check ?? f.kind}. ${f.reason.replace(/`/g, "'")}`;
		});
		if (fixable.length > AGENT_LIST) lines.push(`- and ${fixable.length - AGENT_LIST} more.`);
		return [
			`Audit the Vale style${style ? ` ${style}` : ''} with Vale's audit_style tool and fix what it finds, one rule at a time.`,
			'',
			'For each finding:',
			'1. Read the rule, and the documentation the finding links to.',
			"2. Rewrite the rule as the finding's fix describes.",
			'3. Call diff_rule with the rule on disk as old_path, your version as new_rule, and our documentation as the corpus. Keep the change only if it adds no alerts and removes none.',
			'4. Save it, and run `vale test`.',
			'',
			"Make the fixes that fit the style's declared vale_version first. Before a finding marked raisesFloor, stop and ask me: it raises the Vale version everyone who installs the style needs.",
			"A finding is read from a rule's source and can be wrong. If a rule doesn't do what its finding says, leave it and tell me.",
			'When you change a rule that has no test case, add one first, so the change is checked against it.',
			'',
			'An audit on vale.sh found these:',
			...lines
		].join('\n');
	});

	let copied = $state(false);
	let copyTimer: ReturnType<typeof setTimeout>;
	function copyPrompt() {
		void navigator.clipboard.writeText(prompt);
		copied = true;
		clearTimeout(copyTimer);
		copyTimer = setTimeout(() => (copied = false), 1500);
	}

	function runPackage(name: string) {
		if (!choices.includes(name)) return;
		chosen = name;
		void run(name, { packages: [`/wasm/packages/${name}.zip`] });
	}

	async function runFolder(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const picked = Array.from(input.files ?? []);
		input.value = '';
		const files = await Promise.all(
			picked
				.filter((f) => readable(f.name) && f.size < 5 << 20)
				.map(async (f) => ({ path: f.webkitRelativePath || f.name, text: await f.text() }))
		);
		if (!files.length) {
			failure = 'That folder has no rules: a rule is a .yml file inside a style’s directory.';
			return;
		}
		chosen = '';
		void run(files[0].path.split('/')[0], { files });
	}

	async function runZip(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		chosen = '';
		void run(file.name, { zips: [new Uint8Array(await file.arrayBuffer())] });
	}

	// A package page links here with its name.
	onMount(() => {
		const name = new URLSearchParams(location.search).get('package');
		if (name) runPackage(choices.find((c) => c.toLowerCase() === name.toLowerCase()) ?? '');
	});

	const kinds = [
		{
			id: 'upgrade',
			title: 'Upgrades',
			about:
				'What the style does by hand that Vale now does itself, and what lets it change safely: a declared Vale version and test cases.'
		},
		{
			id: 'correctness',
			title: 'Correctness',
			about: 'Rules that compile and don’t match what they mean to.'
		},
		{ id: 'performance', title: 'Performance', about: 'What the style costs to load and to run.' },
		{ id: 'audit', title: 'Unread', about: 'Rules the audit could not read.' }
	] as const;

	const groups = $derived(
		kinds
			.map((k) => ({ ...k, findings: (result?.findings ?? []).filter((f) => f.kind === k.id) }))
			.filter((g) => g.findings.length && (kind === 'all' || kind === g.id))
	);
	const present = $derived(
		kinds.filter((k) => (result?.findings ?? []).some((f) => f.kind === k.id))
	);

	// The findings name code in backticks, as the MCP tool's answers do.
	const parts = (text: string) => text.split('`').map((t, i) => ({ t, code: i % 2 === 1 }));

	// `>=1.0.0` is the legacy "any version" idiom.
	const declared = $derived(result?.vale?.declared?.replace(/^>=\s*/, '') ?? '');
	const needs = $derived(result?.vale?.upgradesNeed ?? '');

	const page = tool('style-audit');

	const faq = [
		{
			q: 'What is a style audit?',
			a: 'It is a review of a Vale style’s rules: which ones a newer Vale can replace or shorten, which patterns match more or less than they mean to, and which rules cost more to run than they need to.'
		},
		{
			q: 'What can I audit?',
			a: 'A package from the library, your own styles folder, or a .zip of one. A folder is read from your disk by the browser.'
		},
		{
			q: 'Are my files uploaded?',
			a: 'No. Vale runs in your browser, and the style is read there. Nothing is sent to a server or stored.'
		},
		{
			q: 'How do I see what a rule costs?',
			a: 'Paste a page of your own writing into the sample box. Vale times every rule over it and lists the slowest, and each finding shows what its rule cost.'
		},
		{
			q: 'How do I make the changes?',
			a: 'Each finding names its fix. The page also writes a prompt that lists the findings, for an agent connected to Vale’s MCP server to work through.'
		}
	];

	const button =
		'inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors focus-within:ring-2 focus-within:ring-lime-500/40 hover:border-lime-500/40 hover:bg-muted/60';
</script>

{#snippet prose(text: string)}
	{#each parts(text) as part}
		{#if part.code}
			<code class="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground">{part.t}</code>
		{:else}{part.t}{/if}
	{/each}
{/snippet}

<ToolPage
	tool={page}
	wide
	lede="Each release teaches Vale to do something a style once had to do for itself. Choose a style to see what a newer Vale would do for it, which rules don’t match what they mean to, and what it costs to run."
	{faq}
>
	<div class="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center">
		<select
			aria-label="A package from the library"
			bind:value={chosen}
			onchange={() => runPackage(chosen)}
			class="h-10 flex-1 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-lime-500/50 focus:outline-none focus:ring-2 focus:ring-lime-500/20"
		>
			<option value="" disabled>A package from the library…</option>
			{#each choices as name}
				<option value={name}>{name}</option>
			{/each}
		</select>
		<label class={button}>
			<FolderUp class="h-4 w-4" aria-hidden="true" />
			Your styles folder
			<input type="file" webkitdirectory multiple class="sr-only" onchange={runFolder} />
		</label>
		<label class={button}>
			<FileArchive class="h-4 w-4" aria-hidden="true" />
			A .zip
			<input type="file" accept=".zip,application/zip" class="sr-only" onchange={runZip} />
		</label>
	</div>

	<div class="mx-auto mt-10 max-w-3xl" aria-live="polite">
		{#if running}
			<p class="rounded-xl border border-border bg-muted/30 p-10 text-center text-muted-foreground">
				Reading {subject}…
			</p>
		{:else if failure}
			<p class="rounded-xl border border-red-500/30 bg-red-500/5 p-6 text-sm text-foreground">
				{failure}
			</p>
		{:else if result}
			<div class="flex flex-wrap items-baseline justify-between gap-3">
				<h2 class="text-lg font-semibold">
					{subject}
					<span class="ml-1 text-sm font-normal text-muted-foreground">
						{result.rulesAudited}
						{result.rulesAudited === 1 ? 'rule' : 'rules'}, {result.count}
						{result.count === 1 ? 'finding' : 'findings'}
					</span>
				</h2>
				{#if needs}
					<p class="text-sm text-muted-foreground">
						{#if declared}
							Declares Vale ≥ {declared}: {result.vale?.withinFloor ?? 0} of the upgrades fit that, and
							{result.vale?.raiseFloor ?? 0} need up to Vale ≥ {needs}.
						{:else}
							The upgrades need Vale ≥ {needs}.
						{/if}
					</p>
				{/if}
			</div>

			{#if result.vale?.byVersion?.length}
				<ul class="mt-4 flex flex-wrap gap-2">
					{#each result.vale.byVersion as v (v.version)}
						<li
							class="rounded-lg border border-border px-3 py-2 text-sm"
							title="What this release of Vale offers the style."
						>
							<span class="font-mono font-medium text-lime-600 dark:text-lime-400"
								>Vale {v.version}</span
							>
							<span class="text-muted-foreground">
								{v.fixes}
								{v.fixes === 1 ? 'fix' : 'fixes'}{#if v.rules}, {v.rules}
									{v.rules === 1 ? 'rule' : 'rules'}{/if}
							</span>
						</li>
					{/each}
				</ul>
			{/if}

			<!-- Timing needs text to lint, which the audit otherwise never reads. -->
			<section class="mt-6 rounded-lg border border-border p-4">
				<h3 class="font-semibold">Time it over a sample</h3>
				<p class="mt-1 text-sm text-muted-foreground">
					Paste a document the style is meant for to see what each rule costs on it.
				</p>
				<textarea
					bind:value={sample}
					rows={4}
					aria-label="A sample document"
					placeholder="A page of your documentation…"
					class="mt-3 w-full rounded-lg border border-border bg-background p-3 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:border-lime-500/50 focus:outline-none focus:ring-2 focus:ring-lime-500/20"
				></textarea>
				<div class="mt-3 flex flex-wrap items-center gap-3">
					<select
						aria-label="The sample's format"
						bind:value={format}
						class="h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-lime-500/50 focus:outline-none focus:ring-2 focus:ring-lime-500/20"
					>
						<option value="md">Markdown</option>
						<option value="adoc">AsciiDoc</option>
						<option value="rst">reStructuredText</option>
						<option value="txt">Plain text</option>
					</select>
					<span class="text-sm text-muted-foreground">against</span>
					<select
						aria-label="An earlier copy of the style, from the library"
						bind:value={baselinePick}
						onchange={baselinePackage}
						class="h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-lime-500/50 focus:outline-none focus:ring-2 focus:ring-lime-500/20"
					>
						<option value="">nothing</option>
						{#each choices as name}
							<option value={name}>{name}, as published</option>
						{/each}
					</select>
					<label
						class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm text-foreground transition-colors focus-within:ring-2 focus-within:ring-lime-500/40 hover:border-lime-500/40 hover:bg-muted/60"
					>
						<FolderUp class="h-4 w-4" aria-hidden="true" />
						{baseline?.files ? baselineName : 'an earlier folder'}
						<input type="file" webkitdirectory multiple class="sr-only" onchange={baselineFolder} />
					</label>
					<button
						type="button"
						onclick={time}
						disabled={!sample.trim()}
						class="inline-flex h-9 items-center rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:border-lime-500/40 hover:bg-muted/60 disabled:opacity-50"
					>
						Time each rule
					</button>
				</div>

				{#if result.compared}
					{@const c = result.compared}
					<p class="mt-4 text-sm text-foreground">
						{c.beforeMs.toFixed(1)} ms before, {c.afterMs.toFixed(1)} ms now, to lint the sample.
					</p>
					<table class="mt-3 w-full text-sm">
						<thead class="text-left text-xs text-muted-foreground">
							<tr>
								<th class="py-1 font-medium">Rule</th>
								<th class="py-1 text-right font-medium">Before</th>
								<th class="py-1 text-right font-medium">Now</th>
								<th class="py-1 pl-4 font-medium">Alerts</th>
								<th class="py-1 text-right font-medium">Lines</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-border">
							{#each c.rules.slice(0, SLOWEST) as r (r.rule)}
								<tr>
									<td class="py-1.5 font-mono">{r.rule}</td>
									<td class="py-1.5 text-right tabular-nums">{r.beforeMs.toFixed(2)} ms</td>
									<td class="py-1.5 text-right tabular-nums">{r.afterMs.toFixed(2)} ms</td>
									<td
										class="py-1.5 pl-4 {r.sameAlerts
											? 'text-muted-foreground'
											: 'text-amber-600 dark:text-amber-400'}"
									>
										{r.sameAlerts ? 'the same' : `${r.afterAlerts}, was ${r.beforeAlerts}`}
									</td>
									<td class="py-1.5 text-right tabular-nums text-muted-foreground">
										{r.beforeLines === r.afterLines
											? r.afterLines
											: `${r.beforeLines} → ${r.afterLines}`}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				{/if}

				{#if result.measured}
					{@const m = result.measured}
					<p class="mt-4 text-sm text-muted-foreground">
						{m.compileFloorMs.toFixed(1)} ms to compile the style, then {m.lintMs.toFixed(1)} ms to lint
						{m.sampleBytes.toLocaleString('en-US')} bytes.
						{#if m.idle}{m.idle} {m.idle === 1 ? 'rule' : 'rules'} never ran on this sample.{/if}
						{#if m.fixableMs}
							{m.fixableMs.toFixed(1)} ms of that is in rules with a speed fix below.
						{/if}
					</p>
					<table class="mt-3 w-full text-sm">
						<thead class="text-left text-xs text-muted-foreground">
							<tr>
								<th class="py-1 font-medium">Rule</th>
								<th class="py-1 text-right font-medium">Time</th>
								<th class="py-1 text-right font-medium">Alerts</th>
							</tr>
						</thead>
						<tbody class="divide-y divide-border">
							{#each m.rules.filter((r) => r.lintMs > 0).slice(0, SLOWEST) as r (r.rule)}
								<tr>
									<td class="py-1.5 font-mono">{r.rule}</td>
									<td class="py-1.5 text-right tabular-nums">{r.lintMs.toFixed(2)} ms</td>
									<td class="py-1.5 text-right tabular-nums">{r.alerts}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				{/if}
			</section>

			{#if result.count === 0}
				<p
					class="mt-4 rounded-xl border border-border bg-muted/30 p-10 text-center text-muted-foreground"
				>
					Nothing to change.
				</p>
			{:else}
				<div class="mt-4 flex flex-wrap items-center gap-2">
					{#each [{ id: 'all', title: 'All' }, ...present] as k}
						<button
							type="button"
							onclick={() => (kind = k.id as typeof kind)}
							class="rounded-full border px-3 py-1 text-sm font-medium transition-colors {kind ===
							k.id
								? 'border-lime-500/50 bg-lime-500/10 text-lime-600 dark:text-lime-400'
								: 'border-border text-muted-foreground hover:border-lime-500/40 hover:text-foreground'}"
						>
							{k.title}
						</button>
					{/each}
				</div>

				{#each groups as group (group.id)}
					<section class="mt-8">
						<h3 class="font-semibold">
							{group.title}
							<span class="ml-1 text-sm font-normal text-muted-foreground"
								>{group.findings.length}</span
							>
						</h3>
						<p class="mt-1 text-sm text-muted-foreground">{group.about}</p>
						<ul class="mt-3 divide-y divide-border rounded-lg border border-border">
							{#each open[group.id] ? group.findings : group.findings.slice(0, FIRST) as f}
								<li class="flex flex-col gap-2 p-4">
									<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
										<span class="font-mono text-sm font-medium">
											{f.rule || `${f.rules?.length ?? 'Several'} rules`}
										</span>
										{#if f.check || f.costClass}
											<span class="font-mono text-xs text-muted-foreground"
												>{f.check || f.costClass}</span
											>
										{/if}
										{#if f.since}
											<span
												class="rounded-full border border-lime-500/40 px-2 py-0.5 font-mono text-[11px] font-medium text-lime-600 dark:text-lime-400"
												title="The fix needs this Vale version or later.">Vale ≥ {f.since}</span
											>
										{/if}
										{#if f.costMs}
											<span class="font-mono text-xs tabular-nums text-muted-foreground"
												>{f.costMs.toFixed(2)} ms on the sample</span
											>
										{/if}
										{#if f.raisesFloor}
											<span
												class="rounded-full border border-amber-500/40 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400"
												title="The package declares an older Vale than this fix needs."
												>raises the floor</span
											>
										{/if}
										{#if f.link}
											<a
												href={f.link}
												target="_blank"
												rel="noreferrer"
												class="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-lime-600 dark:hover:text-lime-400"
											>
												Docs <ExternalLink class="h-3 w-3" aria-hidden="true" />
											</a>
										{/if}
									</div>
									<p class="text-sm text-foreground">{@render prose(f.reason)}</p>
									<p class="text-sm text-muted-foreground">{@render prose(f.fix)}</p>
									{#if f.rules?.length}
										<details class="text-sm text-muted-foreground">
											<summary class="cursor-pointer hover:text-foreground">The rules</summary>
											<p class="mt-2 font-mono text-xs leading-relaxed">{f.rules.join(', ')}</p>
										</details>
									{/if}
								</li>
							{/each}
						</ul>
						{#if group.findings.length > FIRST && !open[group.id]}
							<button
								type="button"
								onclick={() => (open[group.id] = true)}
								class="mt-3 text-sm font-medium text-lime-600 hover:underline dark:text-lime-400"
							>
								Show all {group.findings.length}
							</button>
						{/if}
					</section>
				{/each}
			{/if}
			{#if result.findings.some((f) => f.kind === 'upgrade' || f.kind === 'correctness')}
				<section class="mt-10 rounded-lg border border-border p-4">
					<h3 class="flex items-center gap-2 font-semibold">
						<Bot class="h-4 w-4 text-lime-600 dark:text-lime-400" aria-hidden="true" />
						Fix it with an agent
					</h3>
					<p class="mt-1 text-sm text-muted-foreground">
						Vale's MCP server gives an agent this audit and a way to check each change: it rewrites
						a rule, confirms the alerts are the same, and moves on. It needs Vale 3.32.0 or later.
					</p>

					<p class="mt-4 text-sm font-medium">1. Connect Vale, from the style's repository</p>
					<pre
						class="mt-2 overflow-x-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed text-foreground">claude mcp add vale -- vale mcp
codex mcp add vale -- vale mcp
gemini mcp add vale vale mcp</pre>
					<p class="mt-2 text-sm text-muted-foreground">
						One line, for the agent you use. Other clients are in the
						<a
							href="https://docs.vale.sh/guides/mcp#connecting"
							class="font-medium text-lime-600 hover:underline dark:text-lime-400">MCP guide</a
						>.
					</p>

					<div class="mt-4 flex items-center justify-between gap-3">
						<p class="text-sm font-medium">2. Give it this</p>
						<button
							type="button"
							onclick={copyPrompt}
							class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-sm font-medium text-foreground transition-colors hover:border-lime-500/40 hover:bg-muted/60"
						>
							{#if copied}
								<Check class="h-3.5 w-3.5" aria-hidden="true" /> Copied
							{:else}
								<Copy class="h-3.5 w-3.5" aria-hidden="true" /> Copy
							{/if}
						</button>
					</div>
					<pre
						class="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed text-foreground">{prompt}</pre>

					<p class="mt-4 text-sm font-medium">3. See what it bought</p>
					<p class="mt-1 text-sm text-muted-foreground">
						Come back with the changed style and time it against the published one above, or run
						<code class="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground"
							>vale audit --sample doc.md --baseline before styles</code
						>.
					</p>
				</section>
			{/if}
		{:else}
			<p class="rounded-xl border border-border bg-muted/30 p-10 text-center text-muted-foreground">
				Choose a package, or a style of your own, to audit it.
			</p>
		{/if}
	</div>

	{#snippet about()}
		<h2>What it finds</h2>
		<p>The audit reads each rule where it stands. Nothing is linted unless you give it a sample.</p>
		<ul>
			<li>
				<strong>Upgrades</strong> are rules a newer Vale can replace or shorten, each with the version
				it needs and a link to the docs.
			</li>
			<li>
				<strong>Correctness</strong> findings are patterns that can match more, or less, than the rule
				means to.
			</li>
			<li>
				<strong>Performance</strong> findings are rules that cost more to compile or to run than they
				need to.
			</li>
		</ul>

		<h2>Run it somewhere else</h2>
		<p>
			The same audit is <code>vale audit</code> on the command line, and a tool of Vale’s MCP
			server, where an agent can read the findings and make the changes. See
			<a href="https://docs.vale.sh/guides/mcp">vale mcp</a>.
		</p>
	{/snippet}
</ToolPage>
