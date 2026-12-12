<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import FolderUp from 'lucide-svelte/icons/folder-up';
	import FileArchive from 'lucide-svelte/icons/file-archive';
	import ExternalLink from 'lucide-svelte/icons/external-link';
	import Bot from 'lucide-svelte/icons/bot';
	import Copy from 'lucide-svelte/icons/copy';
	import Check from 'lucide-svelte/icons/check';
	import packages from '$lib/data/packages.json';
	import Gauge from '$lib/components/tools/Gauge.svelte';
	import ToolPage from '$lib/components/tools/ToolPage.svelte';
	import * as Accordion from '$lib/components/ui/accordion';
	import { Button, buttonVariants } from '$lib/components/ui/button';
	import * as Select from '$lib/components/ui/select';
	import { Textarea } from '$lib/components/ui/textarea';
	import { tool } from '$lib/tools';
	import {
		audit,
		readable,
		release,
		report,
		type Audit,
		type Finding,
		type Subject
	} from '$lib/tools/audit';
	import { cn } from '$lib/utils';

	// Only a package with rules has an archive staged for the browser.
	const choices = packages.filter((p) => p.rules.length).map((p) => p.name);

	let chosen = $state('');
	let subject = $state('');
	let running = $state(false);
	let failure = $state('');
	let result = $state<Audit | null>(null);
	// A large style can have hundreds of findings of one check.
	const FIRST = 25;
	let open = $state<Record<string, boolean>>({});

	// The last style audited, kept so a sample can be timed over it.
	let last: Subject | null = null;
	let sample = $state('');
	let format = $state('md');
	const formats = [
		{ id: 'md', label: 'Markdown' },
		{ id: 'adoc', label: 'AsciiDoc' },
		{ id: 'rst', label: 'reStructuredText' },
		{ id: 'txt', label: 'Plain text' }
	];
	const SLOWEST = 15;
	// An earlier copy of the style, to compare with over the sample.
	let baseline = $state<Subject['baseline'] | null>(null);
	let baselineName = $state('');
	let baselinePick = $state('');

	let turns = 0;

	async function run(name: string, what: Subject) {
		last = what;
		subject = name;
		running = true;
		failure = '';
		result = null;
		open = {};
		// A second choice made while the first is read replaces it.
		const turn = ++turns;
		try {
			const answer = await audit(what);
			if (turn === turns) result = answer;
		} catch (err) {
			if (turn === turns) failure = err instanceof Error ? err.message : String(err);
		} finally {
			if (turn === turns) running = false;
		}
	}

	// The engine stays loaded between audits and goes with the page.
	onDestroy(release);

	function time() {
		if (!last || !sample.trim()) return;
		const { sample: _, baseline: __, ...style } = last;
		void run(subject, {
			...style,
			sample: { text: sample, format },
			...(baseline ? { baseline } : {})
		});
	}

	// A select has no empty value, so "nothing" is a value of its own.
	const NONE = 'none';
	function baselinePackage(pick: string) {
		baselinePick = pick === NONE ? '' : pick;
		baseline = baselinePick ? { packages: [`/wasm/packages/${baselinePick}.zip`] } : null;
		baselineName = baselinePick ? `${baselinePick}, as published` : '';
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

	const categories = $derived(result ? report(result) : []);

	const eyebrow =
		'block font-mono text-[11px] font-medium uppercase tracking-[0.13em] text-muted-foreground';

	// One line per category. Only correctness is scored: a defect is a
	// failing, while an upgrade is an offer and a cost is a measurement.
	const tiles = $derived(
		categories
			.filter((c) => c.id !== 'audit')
			.map((c) => {
				const vale = result?.vale;
				const measured = result?.measured;
				if (c.id === 'correctness') {
					return {
						...c,
						figure: '',
						takeaway: c.defects
							? `${count(c.defects, 'rule')} ${c.defects === 1 ? 'doesn’t' : 'don’t'} match what ${c.defects === 1 ? 'it means' : 'they mean'} to.`
							: c.rules
								? `No defects. ${count(c.rules, 'rule')} ${c.rules === 1 ? 'has' : 'have'} wording to check.`
								: 'No defects found.'
					};
				}
				if (c.id === 'upgrade') {
					return {
						...c,
						figure: String(c.findings),
						takeaway: !c.findings
							? 'Nothing a newer Vale would do for it.'
							: needs
								? `${c.findings === 1 ? 'Upgrade' : 'Upgrades'} available, up to Vale ≥ ${vale?.upgradesNeed}.`
								: `${c.findings === 1 ? 'Upgrade' : 'Upgrades'} available.`
					};
				}
				return {
					...c,
					figure: measured ? measured.lintMs.toFixed(1) : String(c.findings),
					takeaway: measured
						? `ms to lint the sample, after ${measured.compileFloorMs.toFixed(1)} ms to compile.`
						: c.findings
							? `Cost ${c.findings === 1 ? 'note' : 'notes'}. Time a sample to see what each is worth.`
							: 'No cost notes.'
				};
			})
	);

	const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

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

	// A file input's label, dressed as an outline button.
	const upload = cn(
		buttonVariants({ variant: 'outline' }),
		'cursor-pointer focus-within:ring-1 focus-within:ring-ring'
	);
</script>

{#snippet prose(text: string)}
	{#each parts(text) as part}
		{#if part.code}
			<code class="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground">{part.t}</code>
		{:else}{part.t}{/if}
	{/each}
{/snippet}

<!-- A mark per kind of finding, each its own shape, so a kind reads without
     its color. Red is for defects alone. -->
{#snippet mark(kind: Finding['kind'] | 'clear')}
	{#if kind === 'correctness'}
		<svg
			viewBox="0 0 12 12"
			class="h-3 w-3 shrink-0 text-red-600 dark:text-red-400"
			aria-hidden="true"><path d="M6 1 11.5 11H.5z" fill="currentColor" /></svg
		>
	{:else if kind === 'upgrade'}
		<svg
			viewBox="0 0 12 12"
			class="h-3 w-3 shrink-0 text-lime-600 dark:text-lime-400"
			aria-hidden="true"><path d="M6 1 11 7H8v4H4V7H1z" fill="currentColor" /></svg
		>
	{:else if kind === 'performance'}
		<span class="h-2.5 w-2.5 shrink-0 bg-muted-foreground" aria-hidden="true"></span>
	{:else if kind === 'clear'}
		<span class="h-2.5 w-2.5 shrink-0 rounded-full bg-lime-500" aria-hidden="true"></span>
	{:else}
		<span
			class="h-2.5 w-2.5 shrink-0 rounded-full border border-muted-foreground"
			aria-hidden="true"
		></span>
	{/if}
{/snippet}

{#snippet finding(f: Finding)}
	<li class="flex flex-col gap-2 p-4">
		<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
			<span class="font-mono text-sm font-medium">
				{f.rule || `${f.rules?.length ?? 'Several'} rules`}
			</span>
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
					title="The package declares an older Vale than this fix needs.">raises the floor</span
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
{/snippet}

<!-- Timing needs text to lint, which the audit otherwise never reads. -->
{#snippet timing(result: Audit)}
	<div class="rounded-lg border border-border p-4">
		<h4 class="font-semibold">Time it over a sample</h4>
		<p class="mt-1 text-sm text-muted-foreground">
			Paste a document the style is meant for to see what each rule costs on it.
		</p>
		<Textarea
			bind:value={sample}
			rows={4}
			aria-label="A sample document"
			placeholder="A page of your documentation…"
			class="mt-3 font-mono"
		/>
		<div class="mt-3 flex flex-wrap items-center gap-3">
			<Select.Root type="single" value={format} onValueChange={(v) => (format = v)}>
				<Select.Trigger class="w-44" aria-label="The sample's format">
					{formats.find((f) => f.id === format)?.label}
				</Select.Trigger>
				<Select.Content>
					<Select.Group>
						{#each formats as f (f.id)}
							<Select.Item value={f.id} label={f.label} />
						{/each}
					</Select.Group>
				</Select.Content>
			</Select.Root>
			<span class="text-sm text-muted-foreground">against</span>
			<Select.Root type="single" value={baselinePick || NONE} onValueChange={baselinePackage}>
				<Select.Trigger class="w-56" aria-label="An earlier copy of the style, from the library">
					{baselinePick ? `${baselinePick}, as published` : 'nothing'}
				</Select.Trigger>
				<Select.Content>
					<Select.Group>
						<Select.Item value={NONE} label="nothing" />
						{#each choices as name}
							<Select.Item value={name} label="{name}, as published" />
						{/each}
					</Select.Group>
				</Select.Content>
			</Select.Root>
			<label class={upload}>
				<FolderUp aria-hidden="true" />
				{baseline?.files ? baselineName : 'an earlier folder'}
				<input type="file" webkitdirectory multiple class="sr-only" onchange={baselineFolder} />
			</label>
			<Button onclick={time} disabled={!sample.trim()}>Time each rule</Button>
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
			<dl class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
				{#each [{ v: `${m.compileFloorMs.toFixed(1)} ms`, l: 'to compile the style' }, { v: `${m.lintMs.toFixed(1)} ms`, l: `to lint ${m.sampleBytes.toLocaleString('en-US')} bytes` }, ...(m.fixableMs ? [{ v: `${m.fixableMs.toFixed(1)} ms`, l: 'in rules with a speed fix' }] : []), ...(m.idle ? [{ v: String(m.idle), l: `${m.idle === 1 ? 'rule' : 'rules'} never ran on it` }] : [])] as s (s.l)}
					<div class="border-t border-border pt-2">
						<dd class="font-mono text-lg tabular-nums">{s.v}</dd>
						<dt class="text-xs text-muted-foreground">{s.l}</dt>
					</div>
				{/each}
			</dl>
			<table class="mt-4 w-full text-sm">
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
	</div>
{/snippet}

<ToolPage
	tool={page}
	wide
	lede="Each release teaches Vale to do something a style once had to do for itself. Choose a style to see what a newer Vale would do for it, which rules don’t match what they mean to, and what it costs to run."
	{faq}
>
	<div class="flex flex-col gap-3 sm:flex-row sm:items-center">
		<Select.Root type="single" value={chosen} onValueChange={runPackage}>
			<Select.Trigger class="h-10 sm:w-80" aria-label="A package from the library">
				{#if chosen}{chosen}{:else}
					<span class="text-muted-foreground">A package from the library…</span>
				{/if}
			</Select.Trigger>
			<Select.Content>
				<Select.Group>
					{#each choices as name}
						<Select.Item value={name} label={name} />
					{/each}
				</Select.Group>
			</Select.Content>
		</Select.Root>
		<label class={cn(upload, 'h-10')}>
			<FolderUp aria-hidden="true" />
			Your styles folder
			<input type="file" webkitdirectory multiple class="sr-only" onchange={runFolder} />
		</label>
		<label class={cn(upload, 'h-10')}>
			<FileArchive aria-hidden="true" />
			A .zip
			<input type="file" accept=".zip,application/zip" class="sr-only" onchange={runZip} />
		</label>
	</div>

	<div class="mt-8" aria-live="polite">
		{#if running}
			<p class="rounded-xl border border-border bg-muted/30 p-10 text-center text-muted-foreground">
				Reading {subject}…
			</p>
		{:else if failure}
			<p class="rounded-xl border border-red-500/30 bg-red-500/5 p-6 text-sm text-foreground">
				{failure}
			</p>
		{:else if result}
			<article class="rounded-xl border border-border bg-card">
				<header
					class="flex flex-wrap items-baseline justify-between gap-2 border-b border-border px-6 py-4"
				>
					<h2 class="text-lg font-semibold">{subject}</h2>
					<p class="text-sm text-muted-foreground">
						{count(result.rulesAudited, 'rule')} audited · {count(result.count, 'finding')}
					</p>
				</header>

				<!-- The audit at a glance; each tile jumps to its category. -->
				<nav
					aria-label="Summary"
					class="grid divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0"
				>
					{#each tiles as t (t.id)}
						<a
							href="#audit-{t.id}"
							class="group flex items-center gap-4 px-6 py-6 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
						>
							{#if t.score !== undefined}
								<Gauge score={t.score} />
							{:else}
								<span
									class="font-mono text-4xl font-medium tabular-nums tracking-tight {t.id ===
										'upgrade' && t.figure !== '0'
										? 'text-lime-600 dark:text-lime-400'
										: 'text-foreground'}">{t.figure}</span
								>
							{/if}
							<span class="min-w-0">
								<span class={eyebrow}>{t.title}</span>
								<span class="mt-1 block text-sm text-foreground/85">{t.takeaway}</span>
							</span>
						</a>
					{/each}
				</nav>

				{#each categories as c (c.id)}
					<section
						id="audit-{c.id}"
						class="grid scroll-mt-24 gap-x-10 gap-y-6 border-t border-border px-6 py-10 lg:grid-cols-[15rem_minmax(0,1fr)]"
					>
						<div>
							<h3 class="flex items-center gap-2.5 text-lg font-semibold">
								{@render mark(c.rows.length ? c.id : 'clear')}
								{c.title}
							</h3>
							<p class="mt-2 text-sm leading-6 text-muted-foreground">{c.about}</p>
							{#if c.rows.length}
								<p class="mt-3 font-mono text-xs text-muted-foreground">
									{count(c.findings, 'finding')} in {count(c.rules, 'rule')}
								</p>
							{/if}
						</div>

						<div class="min-w-0">
							{#if c.id === 'upgrade' && needs}
								<p class="text-sm text-muted-foreground">
									{#if declared}
										Declares Vale ≥ {declared}: {result.vale?.withinFloor ?? 0} of the upgrades fit that,
										and
										{result.vale?.raiseFloor ?? 0} need up to Vale ≥ {needs}.
									{:else}
										The upgrades need Vale ≥ {needs}.
									{/if}
								</p>
								{#if result.vale?.byVersion?.length}
									<ul class="mb-6 mt-3 flex flex-wrap gap-2">
										{#each result.vale.byVersion as v (v.version)}
											<li
												class="rounded-lg border border-border px-3 py-2 text-sm"
												title="What this release of Vale offers the style."
											>
												<span class="font-mono font-medium text-lime-600 dark:text-lime-400"
													>Vale {v.version}</span
												>
												<span class="text-muted-foreground">
													{count(v.fixes, 'fix', 'fixes')}{#if v.rules}, {count(
															v.rules,
															'rule'
														)}{/if}
												</span>
											</li>
										{/each}
									</ul>
								{/if}
							{/if}

							{#if c.id === 'performance'}
								{@render timing(result)}
							{/if}

							{#if c.rows.length}
								<Accordion.Root
									type="multiple"
									class="border-t border-border {c.id === 'performance' ? 'mt-6' : ''}"
								>
									{#each c.rows as row (row.id)}
										{@const key = `${c.id}:${row.id}`}
										<Accordion.Item value={key}>
											<Accordion.Trigger level={4} class="gap-3 py-3 hover:no-underline">
												<span class="flex min-w-0 flex-1 items-center gap-3 text-left">
													{@render mark(c.id)}
													<span class="truncate font-mono text-sm">{row.id}</span>
													<span class="ml-auto shrink-0 text-xs font-normal text-muted-foreground">
														{count(row.rules, 'rule')}
													</span>
												</span>
											</Accordion.Trigger>
											<Accordion.Content>
												<ul class="divide-y divide-border rounded-lg border border-border">
													{#each open[key] ? row.findings : row.findings.slice(0, FIRST) as f}
														{@render finding(f)}
													{/each}
												</ul>
												{#if row.findings.length > FIRST && !open[key]}
													<Button
														variant="link"
														class="mt-2 h-auto p-0"
														onclick={() => (open[key] = true)}
													>
														Show all {row.findings.length}
													</Button>
												{/if}
											</Accordion.Content>
										</Accordion.Item>
									{/each}
								</Accordion.Root>
							{:else}
								<p class="text-sm text-muted-foreground {c.id === 'performance' ? 'mt-6' : ''}">
									Nothing to change.
								</p>
							{/if}
						</div>
					</section>
				{/each}
			</article>

			{#if result.findings.some((f) => f.kind === 'upgrade' || f.kind === 'correctness')}
				<section class="mt-10 rounded-xl border border-border p-6">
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
						<Button variant="outline" size="sm" onclick={copyPrompt}>
							{#if copied}
								<Check aria-hidden="true" /> Copied
							{:else}
								<Copy aria-hidden="true" /> Copy
							{/if}
						</Button>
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
