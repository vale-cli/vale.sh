<script lang="ts">
	/*
		A Vale run that shows why Vale isn't a list of regular expressions.

		Each file and every alert come from src/lib/data/terminal.json, which
		script/terminal.mjs writes by running Vale over script/terminal. Nothing
		here is typed in: change a rule there and run the script, and this
		follows. The config and rules stay out of view: the demo shows what Vale
		reports, not how it's set up.

		Each alert can be chosen from the output or from the file. Choosing one
		opens a note under it in the output: what it took beyond a pattern. The
		dotted
		words are the near misses: text a pattern would have matched and Vale,
		reading the document, left alone.

		There's a file of each kind Vale reads: Markdown, a commit message read
		through a TextFSM View, and Rust whose comments are Markdown. The other
		formats are linked under the window. Each file is run through Vale's
		own output and three templates. Every output is what Vale printed; the
		CLI one is laid out from the alerts, and a test holds it to the
		recorded text.
	*/
	import { onMount } from 'svelte';
	import data from '$lib/data/terminal.json';
	import Prompt from '$lib/components/term/Prompt.svelte';
	import TermWindow from '$lib/components/term/TermWindow.svelte';
	import type { Os } from '$lib/platform.svelte';
	import {
		about,
		others,
		reading,
		segments,
		shell,
		summary,
		type Demo
	} from '$lib/terminal-session';

	let {
		demo = data as unknown as Demo,
		os,
		autoplay = true
	}: { demo?: Demo; os?: Os; autoplay?: boolean } = $props();

	let formatId = $state('md');
	const session = $derived(demo.formats.find((f) => f.id === formatId) ?? demo.formats[0]);
	const rows = $derived(segments(session));
	const read = $derived(reading(session));
	// A scope's name heads each run of lines in it, past the blank lines between.
	const heads = $derived(
		read.map(({ label }, i) => {
			const before = read.slice(0, i).findLast((r) => r.label);
			return !!label && label !== before?.label;
		})
	);
	// The file with its alerts, or as Vale reads it: by scope, with what it skips dimmed.
	let view = $state<'alerts' | 'scopes'>('alerts');
	const title = { mac: 'zsh — docs', windows: 'PowerShell', linux: 'bash — docs' };

	let runId = $state('cli');
	let chosen = $state(0);

	const run = $derived(session.runs.find((r) => r.id === runId) ?? session.runs[0]);
	const printed = $derived(run.stdout.replace(/\n+$/, '').split('\n'));

	function open(id: string) {
		touched = true;
		formatId = id;
		chosen = 0;
	}

	function pick(id: string) {
		touched = true;
		runId = id;
	}
	// Once the reader picks something, the tour stops for good.
	let touched = $state(false);

	const alert = $derived(session.alerts[chosen]);

	function choose(index: number) {
		touched = true;
		chosen = index;
		view = 'alerts';
	}

	// Vale's colors for each level, in both themes.
	const level: Record<string, { text: string; line: string; bg: string }> = {
		error: {
			text: 'text-red-600 dark:text-red-400',
			line: 'decoration-red-500',
			bg: 'bg-red-500/10'
		},
		warning: {
			text: 'text-amber-600 dark:text-amber-400',
			line: 'decoration-amber-500',
			bg: 'bg-amber-500/10'
		},
		suggestion: {
			text: 'text-sky-600 dark:text-sky-400',
			line: 'decoration-sky-500',
			bg: 'bg-sky-500/10'
		}
	};

	// A long file scrolls in its own box: keep the chosen alert's line in view.
	let page = $state<HTMLElement>();
	$effect(() => {
		const row = page?.querySelector<HTMLElement>(`[data-line="${alert.Line}"]`);
		if (page && row)
			page.scrollTo({ top: row.offsetTop - page.offsetTop - 48, behavior: 'smooth' });
	});

	let root: HTMLElement;
	onMount(() => {
		if (!autoplay || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let visible = false;
		const seen = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), {
			threshold: 0.4
		});
		seen.observe(root);
		const timer = setInterval(() => {
			if (touched) return clearInterval(timer);
			if (visible && !document.hidden) chosen = (chosen + 1) % session.alerts.length;
		}, 4000);
		return () => {
			clearInterval(timer);
			seen.disconnect();
		};
	});
</script>

<!-- What an alert took beyond a pattern, opened under it. -->
{#snippet why(check: string, severity: string)}
	<span
		class="my-1 block whitespace-normal rounded-md border border-border/60 px-3 py-2 font-sans text-sm leading-snug"
		aria-live="polite"
	>
		<span class="font-medium {level[severity].text}">{demo.notes[check].label}.</span>
		<span class="text-foreground/85">{demo.notes[check].detail}</span>
		{#if demo.notes[check].real.length}
			<span class="mt-1.5 block text-xs text-muted-foreground">
				In a package:
				{#each demo.notes[check].real as r, i (r.id)}{i ? ', ' : ''}<a
						href={r.href}
						class="font-mono text-foreground underline decoration-border underline-offset-4 hover:text-primary hover:decoration-primary"
						>{r.id}</a
					>{/each}
			</span>
		{/if}
	</span>
{/snippet}

<div bind:this={root}>
	<TermWindow {title} {os} size="md">
		<div class="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:divide-x lg:divide-border/60">
			<!-- The files Vale read. -->
			<section class="min-w-0" aria-label="The files">
				<div
					class="flex flex-wrap items-center gap-1 border-b border-border/60 px-4 py-2.5"
					role="group"
					aria-label="File"
				>
					<span
						class="mr-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground/80"
						>File</span
					>
					{#each demo.formats as f (f.id)}
						<button
							type="button"
							aria-pressed={formatId === f.id}
							onclick={() => open(f.id)}
							class="rounded-md border px-2 py-0.5 text-xs transition-colors {formatId === f.id
								? 'border-lime-500/50 bg-lime-500/10 text-foreground'
								: 'border-transparent text-muted-foreground hover:text-foreground'}"
							>{f.label}</button
						>
					{/each}
				</div>
				<div
					class="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-1.5 font-mono text-xs text-foreground"
				>
					<span class="truncate">{session.path}</span>
					<div class="flex shrink-0 gap-1" role="group" aria-label="Show">
						{#each [['alerts', 'Alerts'], ['scopes', 'Scopes']] as [id, name] (id)}
							<button
								type="button"
								aria-pressed={view === id}
								onclick={() => {
									touched = true;
									view = id as typeof view;
								}}
								class="rounded-md border px-2 py-0.5 font-sans transition-colors {view === id
									? 'border-lime-500/50 bg-lime-500/10 text-foreground'
									: 'border-transparent text-muted-foreground hover:text-foreground'}"
								>{name}</button
							>
						{/each}
					</div>
				</div>

				<div
					bind:this={page}
					class="max-h-[28.5rem] overflow-auto py-3 font-mono text-[12.5px] leading-6"
				>
					{#if view === 'scopes'}
						{#each read as { parts, label }, i (i)}
							{#if heads[i]}
								<div
									class="flex select-none pr-4 {i ? 'mt-2' : ''} text-[11px] leading-5 {label ===
									'skipped'
										? 'text-muted-foreground/60'
										: 'text-lime-700 dark:text-lime-400'}"
								>
									<span class="w-9 shrink-0"></span>{label}
								</div>
							{/if}
							<div class="flex pr-4">
								<span class="w-9 shrink-0 select-none pr-3 text-right text-muted-foreground/50"
									>{i + 1}</span
								>
								<code class="whitespace-pre"
									>{#each parts as part, j (j)}<span
											class={!part.scopes.length
												? 'text-foreground/30'
												: part.scopes.includes('code')
													? 'rounded-sm bg-amber-500/10 text-amber-700 dark:text-amber-300'
													: 'text-foreground'}>{part.text}</span
										>{/each}</code
								>
							</div>
						{/each}
					{:else}
						{#each rows as segs, i (i)}
							<div
								data-line={i + 1}
								class="flex pr-4 transition-colors {alert.Line === i + 1
									? level[alert.Severity].bg
									: ''}"
							>
								<span class="w-9 shrink-0 select-none pr-3 text-right text-muted-foreground/50"
									>{i + 1}</span
								>
								<code class="whitespace-pre text-foreground/85"
									>{#each segs as seg, j (j)}{#if seg.kind === 'alert'}{@const a =
												session.alerts[seg.index]}<button
												type="button"
												onclick={() => choose(seg.index)}
												class="rounded-sm underline decoration-wavy decoration-from-font underline-offset-4 {level[
													a.Severity
												].line} {seg.index === chosen
													? `${level[a.Severity].bg} text-foreground`
													: ''}"
												aria-label="{a.Severity}: {a.Message}">{seg.text}</button
											>{:else if seg.kind === 'skip'}<span
												class="underline decoration-muted-foreground/50 decoration-dotted underline-offset-4 {seg.check ===
												alert.Check
													? 'text-lime-700 dark:text-lime-400'
													: ''}"
												title="Not reported: {demo.notes[seg.check].label.toLowerCase()}"
												>{seg.text}</span
											>{:else}{seg.text}{/if}{/each}</code
								>
							</div>
						{/each}
					{/if}
				</div>
				<p class="border-t border-border/60 px-4 py-2.5 text-xs text-muted-foreground">
					{#if view === 'scopes'}
						Vale reads the bright text, in the scope named above it. A rule names the scope it
						checks, such as <span class="font-mono">heading</span>; the dimmed markup and code, and
						the
						<span class="rounded-sm bg-amber-500/10 px-0.5 text-amber-700 dark:text-amber-300"
							>code spans</span
						>, are left out of prose rules.
					{:else}
						<span
							class="underline decoration-muted-foreground/50 decoration-dotted underline-offset-4"
							>Dotted</span
						> text is what a pattern would have matched and Vale didn't report. Choose an alert to see
						why.
					{/if}
				</p>
			</section>

			<!-- What Vale printed. -->
			<section class="min-w-0 border-t border-border/60 lg:border-t-0" aria-label="Vale's output">
				<div
					class="flex flex-wrap items-center gap-1 border-b border-border/60 px-4 py-2.5"
					role="group"
					aria-label="Output"
				>
					<span
						class="mr-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground/80"
						>Output</span
					>
					{#each session.runs as r (r.id)}
						<button
							type="button"
							aria-pressed={runId === r.id}
							onclick={() => pick(r.id)}
							class="rounded-md border px-2 py-0.5 text-xs transition-colors {runId === r.id
								? 'border-lime-500/50 bg-lime-500/10 text-foreground'
								: 'border-transparent text-muted-foreground hover:text-foreground'}"
							>{r.label}</button
						>
					{/each}
				</div>

				<div class="px-4 pb-4 pt-3 font-mono text-[12.5px] leading-relaxed">
					{#if run.about}
						<div class="mb-1 text-muted-foreground"># {run.about}</div>
					{/if}
					<div class="flex items-start justify-between gap-3">
						<div class="min-w-0 whitespace-pre-wrap break-words text-foreground">
							<span class="text-lime-600 dark:text-lime-400"><Prompt {os} /></span>
							<!-- Each word stays whole, so the line breaks at spaces, not after "--". -->
							{#each shell(run).split(' ') as word, i (i)}{i ? ' ' : ''}<span
									class="whitespace-nowrap">{word}</span
								>{/each}
						</div>
						<span
							class="mt-0.5 shrink-0 rounded px-1.5 text-[11px] {run.exit
								? 'bg-red-500/10 text-red-600 dark:text-red-400'
								: 'bg-lime-500/10 text-lime-700 dark:text-lime-400'}"
							title="The exit status: 1 when an error is reported, which fails a build"
							>exit {run.exit}</span
						>
					</div>

					{#if run.id === 'cli'}
						<div class="mt-3 font-medium text-foreground underline underline-offset-4">
							{session.path}
						</div>
						<ol class="mt-1">
							{#each session.alerts as a, i (i)}
								<li>
									<button
										type="button"
										onclick={() => choose(i)}
										aria-expanded={i === chosen}
										class="-mx-2 grid w-[calc(100%+1rem)] grid-cols-[3.25rem_5.75rem_minmax(0,1fr)] rounded-md px-2 py-1 text-left transition-colors {i ===
										chosen
											? level[a.Severity].bg
											: 'hover:bg-muted/50'}"
									>
										<span class="text-muted-foreground">{a.Line}:{a.Span[0]}</span>
										<span class={level[a.Severity].text}>{a.Severity}</span>
										<span class="text-foreground"
											>{a.Message}
											<span class="text-muted-foreground/70">{a.Check}</span></span
										>
									</button>
									{#if i === chosen}{@render why(a.Check, a.Severity)}{/if}
								</li>
							{/each}
						</ol>
						<div class="mt-3 text-muted-foreground">
							<span class="text-red-600 dark:text-red-400">✖</span>
							{summary(session.alerts)}
						</div>
					{:else}
						<!-- As Vale printed it. A line about one of the alerts can choose it. -->
						<pre
							class="-mx-2 mt-2 max-h-80 overflow-auto px-2 text-[12px] leading-5 text-foreground/85">{#each printed as text, i (i)}{@const at =
									about(text, session.alerts)}{#if at >= 0}<span
										role="button"
										tabindex="0"
										onclick={() => choose(at)}
										onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && choose(at)}
										class="-mx-1 block cursor-pointer rounded-sm px-1 {at === chosen
											? level[session.alerts[at].Severity].bg
											: 'hover:bg-muted/50'}">{text || ' '}</span
									>{#if at === chosen && printed.findIndex((t) => about(t, session.alerts) === at) === i}{@render why(
											session.alerts[at].Check,
											session.alerts[at].Severity
										)}{/if}{:else}<span class="block">{text || ' '}</span>{/if}{/each}</pre>
					{/if}
				</div>
			</section>
		</div>
	</TermWindow>
	<p class="mt-3 text-sm leading-relaxed text-muted-foreground">
		Vale also reads
		{#each others as [name, href], i (href)}<a
				{href}
				class="text-foreground/85 underline decoration-border underline-offset-4 hover:decoration-foreground"
				>{name}</a
			>{i < others.length - 2 ? ', ' : i === others.length - 2 ? ', and ' : '.'}{/each}
	</p>
</div>
