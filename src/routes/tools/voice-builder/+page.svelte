<script lang="ts">
	import { onDestroy } from 'svelte';
	import Download from 'lucide-svelte/icons/download';
	import FileUp from 'lucide-svelte/icons/file-up';
	import FolderOpen from 'lucide-svelte/icons/folder-open';
	import Rss from 'lucide-svelte/icons/rss';
	import Plus from 'lucide-svelte/icons/plus';
	import TextQuote from 'lucide-svelte/icons/text-quote';
	import X from 'lucide-svelte/icons/x';
	import ToolPage from '$lib/components/tools/ToolPage.svelte';
	import { Checkbox } from '$lib/components/ui/checkbox';
	import CopyButton from '$lib/components/tools/CopyButton.svelte';
	import Formats from '$lib/components/tools/Formats.svelte';
	import Shell from '$lib/components/term/Shell.svelte';
	import Draft from './Draft.svelte';
	import { tool } from '$lib/tools';
	import { accept, FileError, formatOf, readFile } from '$lib/tools/files';
	import { FeedError, SUMMARY_WORDS, fromBlog, wordCount, type Fetched } from '$lib/tools/feed';
	import { settled } from '$lib/tools/settle.svelte';
	import { createEngine, type Engine, type ValeSpec } from '$lib/tools/vale';
	import {
		HABITS,
		MEASURES,
		MIN_PIECES,
		archive,
		heldOut,
		opposed,
		probeConfig,
		probeFiles,
		ranges,
		rates,
		read,
		styleConfig,
		styleFiles,
		styleName,
		verdict,
		type Habit,
		type Reading
	} from '$lib/tools/voice';
	import { example } from '$lib/tools/voice-example';

	const page = tool('voice-builder');

	let { data } = $props();

	// The candidate habit rules, as files: the Vale plugin's own, copied by
	// `make voice` from the `voice` skill that mines a corpus with them.
	const habits: Habit[] = Object.entries(
		import.meta.glob<string>('$lib/tools/voice/*.yml', {
			query: '?raw',
			import: 'default',
			eager: true
		})
	).map(([path, yaml]) => ({
		name: path
			.split('/')
			.pop()!
			.replace(/\.yml$/, ''),
		yaml
	}));

	/*
		One engine measures everything on the page, a piece at a time. The
		engine keeps only the newest request that is waiting, so the pieces
		queue here instead.
	*/
	let engine: Engine | null = null;
	let spec: ValeSpec | null = null;
	let queue: Promise<unknown> = Promise.resolve();
	let failed = $state<string | null>(null);

	function measure(text: string): Promise<Reading | null> {
		const run = queue.then(async () => {
			spec ??= {
				packages: [
					{
						url: URL.createObjectURL(new Blob([archive(probeFiles(habits)) as BlobPart])),
						prefix: '/probe'
					}
				],
				config: probeConfig('/probe')
			};
			engine ??= createEngine(spec);
			const alerts = await engine.lint(text);
			return alerts ? read(alerts) : null;
		});
		queue = run.catch((e) => {
			failed = e instanceof Error ? e.message : String(e);
		});
		return run;
	}
	onDestroy(() => engine?.dispose());

	/** A piece of the writer's own: `reading` is undefined until Vale has read it. */
	type Piece = { id: number; name: string; text: string; reading?: Reading | null };
	const MAX_PIECES = 40;
	let pieces = $state<Piece[]>([]);
	let ids = 0;

	function add(name: string, text: string) {
		if (!text.trim() || pieces.length >= MAX_PIECES) return;
		const id = ++ids;
		pieces.push({ id, name, text });
		measure(text)
			.then((reading) => {
				const piece = pieces.find((p) => p.id === id);
				if (piece) piece.reading = reading;
			})
			.catch(() => {});
	}

	// A pasted piece is named for its first line.
	const titleOf = (text: string) => {
		const line =
			text
				.split('\n')
				.find((l) => l.trim())
				?.replace(/^[#>*\s]+/, '') ?? '';
		return line.length > 48 ? `${line.slice(0, 47).trimEnd()}…` : line;
	};

	let pasted = $state('');
	function addPasted() {
		add(titleOf(pasted), pasted);
		pasted = '';
	}

	let picker: HTMLInputElement;
	let dragging = $state(0);
	let problem = $state('');
	async function open(files: FileList | null | undefined) {
		problem = '';
		for (const file of files ?? []) {
			try {
				const loaded = await readFile(file);
				add(loaded.name, loaded.text);
			} catch (e) {
				problem = e instanceof FileError ? e.message : `“${file.name}” couldn’t be opened.`;
			}
		}
	}

	// A folder's files, in the order they're named; files Vale can't read are skipped.
	let folderPicker: HTMLInputElement;
	async function openAll(files: File[]) {
		problem = '';
		const readable = files
			.filter(
				(f) =>
					!(f.webkitRelativePath || f.name).split('/').some((part) => part.startsWith('.')) &&
					formatOf(f.name)
			)
			.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
		if (!readable.length) {
			problem = 'That folder has no files this can read.';
			return;
		}
		for (const file of readable) {
			if (pieces.length >= MAX_PIECES) break;
			try {
				const loaded = await readFile(file);
				add(loaded.name, loaded.text);
			} catch {
				// One unreadable file in a folder doesn't stop the rest.
			}
		}
		if (readable.length > MAX_PIECES) problem = `Only the first ${MAX_PIECES} pieces were added.`;
	}

	// Everything under a dropped folder, leaving out hidden ones.
	async function entries(entry: FileSystemEntry): Promise<File[]> {
		if (entry.name.startsWith('.')) return [];
		if (entry.isFile) {
			return new Promise((ok) =>
				(entry as FileSystemFileEntry).file(
					(f) => ok([f]),
					() => ok([])
				)
			);
		}
		const reader = (entry as FileSystemDirectoryEntry).createReader();
		const out: File[] = [];
		for (;;) {
			const batch = await new Promise<FileSystemEntry[]>((ok) =>
				reader.readEntries(ok, () => ok([]))
			);
			if (!batch.length) break;
			for (const e of batch) out.push(...(await entries(e)));
		}
		return out;
	}

	function drop(data: DataTransfer | null) {
		const dropped = [...(data?.items ?? [])]
			.map((item) => item.webkitGetAsEntry?.())
			.filter((e): e is FileSystemEntry => !!e);
		if (!dropped.some((e) => e.isDirectory)) return open(data?.files);
		return Promise.all(dropped.map(entries)).then((all) => openAll(all.flat()));
	}

	// A blog's posts, read from its feed through vale.sh.
	let blogUrl = $state('');
	let fetching = $state(false);
	async function get(url: string): Promise<Fetched> {
		const res = await fetch(`/tools/voice-builder/fetch?url=${encodeURIComponent(url)}`);
		const body = await res.json().catch(() => ({}));
		if (!res.ok) throw new FeedError(body.message ?? 'That address couldn’t be read.');
		return body as Fetched;
	}
	async function addBlog() {
		problem = '';
		let address = blogUrl.trim();
		if (!/^https?:\/\//i.test(address)) address = `https://${address}`;
		fetching = true;
		try {
			const blog = await fromBlog(address, get, MAX_PIECES - pieces.length);
			let short = 0;
			let added = 0;
			for (const post of blog.posts) {
				if (pieces.length >= MAX_PIECES) break;
				const file = new File([post.html], `${post.title || 'Untitled'}.html`, {
					type: 'text/html'
				});
				const loaded = await readFile(file).catch(() => null);
				if (!loaded) continue;
				if (wordCount(loaded.text) < SUMMARY_WORDS) short++;
				add(post.title || 'Untitled', loaded.text);
				added++;
			}
			blogUrl = '';
			if (added && short > added / 2) {
				problem = `Only a summary of most posts could be read, so these ${added} pieces are short. Open the posts’ files for a truer reading.`;
			}
		} catch (e) {
			problem = e instanceof FeedError ? e.message : 'That address couldn’t be read.';
		} finally {
			fetching = false;
		}
	}

	async function sample() {
		const { samples } = await import('$lib/tools/voice-samples');
		pieces = [];
		for (const s of samples) add(s.name, s.text);
	}

	// Writing that isn't the writer's, to see the habits against.
	let other = $state('');
	const otherInput = settled(() => other, 400);
	let otherReading = $state.raw<{ text: string; reading: Reading | null } | null>(null);
	$effect(() => {
		const text = otherInput.value;
		if (!text.trim()) {
			otherReading = null;
			return;
		}
		measure(text)
			.then((reading) => {
				if (text === otherInput.value) otherReading = { text, reading };
			})
			.catch(() => {});
	});

	/*
		Before the first piece, the page shows what it makes: the sample posts as
		Vale read them at build time, so nothing is downloaded to draw it.
	*/
	const EXAMPLE: Piece[] = example.map((e, i) => ({ id: -1 - i, text: '', ...e }));
	const demo = $derived(pieces.length === 0);
	const read_ = $derived(demo ? EXAMPLE : pieces.filter((p) => p.reading));
	const readings = $derived(read_.map((p) => p.reading!));
	const waiting = $derived(pieces.some((p) => p.reading === undefined));
	const enough = $derived(readings.length >= MIN_PIECES);
	const words = $derived(readings.reduce((a, p) => a + p.words, 0));

	// How many standard deviations each side of the mean.
	const WIDTHS = [
		{ k: 1.5, label: 'Tight' },
		{ k: 2, label: 'Standard' },
		{ k: 3, label: 'Loose' }
	];
	let k = $state(2);
	const range = $derived(enough ? ranges(readings, k) : null);
	const held = $derived(enough ? heldOut(readings, k) : null);
	const inside = $derived(held?.filter((out) => out.length === 0).length ?? 0);

	const rate = $derived(rates(readings));
	const contrast = $derived(otherReading?.reading ? rates([otherReading.reading]) : null);
	const verdicts = $derived(
		contrast
			? opposed(
					Object.fromEntries(
						habits.map((h) => [h.name, verdict(rate[h.name] ?? 0, contrast[h.name] ?? 0)])
					)
				)
			: {}
	);
	const rows = $derived(
		habits
			.map((habit) => ({
				habit,
				mine: rate[habit.name] ?? 0,
				theirs: contrast ? (contrast[habit.name] ?? 0) : null,
				verdict: verdicts[habit.name] ?? null
			}))
			.sort((a, b) => b.mine - a.mine || a.habit.name.localeCompare(b.habit.name))
	);

	// What the writer ticked or unticked; the rest follow the verdicts.
	let choice = $state<Record<string, boolean>>({});
	const banned = $derived(
		rows.filter((r) => choice[r.habit.name] ?? r.verdict?.kind === 'ban').map((r) => r.habit)
	);

	let named = $state('House');
	const name = $derived(styleName(named));
	const files = $derived(range ? styleFiles(name, range, banned) : null);
	const ini = $derived(styleConfig(name));

	function download() {
		if (!files) return;
		const all: Record<string, string> = { '.vale.ini': ini };
		for (const [path, text] of Object.entries(files)) all[`styles/${path}`] = text;
		const url = URL.createObjectURL(
			new Blob([archive(all) as BlobPart], { type: 'application/zip' })
		);
		const a = document.createElement('a');
		a.href = url;
		a.download = `${name}-voice.zip`;
		a.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	}

	const one = (n: number) => n.toFixed(1);
	const button =
		'inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-lime-500/40 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 max-sm:min-h-9 max-sm:px-3';
	const heading = 'text-lg font-medium text-foreground';
	const th =
		'px-3 py-2 text-left text-xs font-medium uppercase tracking-[0.06em] text-muted-foreground';

	const faq = [
		{
			q: 'What is a writing voice?',
			a: 'It is how your writing sounds when nobody has edited it toward someone else’s: how long your sentences run, how hard your words are, whether you say “we,” whether you ever open a sentence with “So.” This tool measures those things in writing you already have.'
		},
		{
			q: 'How many pieces do I need?',
			a: 'Three at the least, and five or more is better. Each piece should be a few hundred words, since a score taken from one paragraph says little. Use pieces you wrote yourself and were happy with.'
		},
		{
			q: 'How are the ranges worked out?',
			a: 'Each measure is taken from every piece. The range is the average across the pieces, plus and minus two standard deviations, and never narrower than a tenth of the average on each side. The lowest and highest piece would be too tight, because a handful of pieces never shows a voice’s whole range.'
		},
		{
			q: 'What is the other writing for?',
			a: 'A habit shows only against writing that lacks it. If you never use a semicolon, that says something only once it is clear that other writers on the same subject do. Paste a piece by someone else, or a draft from an AI assistant, and the tool suggests which habits to ban.'
		},
		{
			q: 'What do I do with the style?',
			a: 'The download is a style for Vale, an open-source linter for prose. Unzip it into a project and run Vale on a draft, in your editor, in CI, or on what an agent writes: “Use it with an agent” below has the steps. Each rule says what is off and which way to move it.'
		},
		{
			q: 'Is my writing uploaded?',
			a: 'No. Vale runs in your browser, and the style is built there too. Files and pasted writing are not sent to a server, stored, or read by any model. A blog’s address is the one exception: vale.sh fetches its public feed for the page, since a browser can’t read another site itself, and stores nothing.'
		}
	];
</script>

<ToolPage
	tool={page}
	wide
	lede="Add three or more pieces you wrote. Vale measures how they read and which habits they have, then writes the rules that hold a new draft to them."
	{faq}
>
	<!-- 1. The writer's own pieces. -->
	<section
		class="rounded-2xl border bg-card p-5 shadow-sm transition-colors {dragging
			? 'border-lime-500/60'
			: 'border-border'}"
		aria-labelledby="pieces"
		ondragenter={(e) => {
			if (e.dataTransfer?.types.includes('Files')) dragging++;
		}}
		ondragleave={() => (dragging = Math.max(0, dragging - 1))}
		ondragover={(e) => e.preventDefault()}
		ondrop={(e) => {
			e.preventDefault();
			dragging = 0;
			drop(e.dataTransfer);
		}}
	>
		<div class="flex flex-wrap items-center justify-between gap-2">
			<h2 id="pieces" class={heading}>Your writing</h2>
			<div class="flex flex-wrap items-center gap-2">
				<button type="button" class={button} onclick={() => picker.click()}>
					<FileUp class="h-3.5 w-3.5" aria-hidden="true" />
					Open files
				</button>
				<button type="button" class={button} onclick={() => folderPicker.click()}>
					<FolderOpen class="h-3.5 w-3.5" aria-hidden="true" />
					Open a folder
				</button>
				<button type="button" class={button} onclick={sample}>
					<TextQuote class="h-3.5 w-3.5" aria-hidden="true" />
					Try a sample
				</button>
				<input
					bind:this={picker}
					type="file"
					multiple
					{accept}
					class="hidden"
					onchange={(e) => {
						open(e.currentTarget.files);
						e.currentTarget.value = '';
					}}
				/>
				<input
					bind:this={folderPicker}
					type="file"
					webkitdirectory
					class="hidden"
					onchange={(e) => {
						openAll([...(e.currentTarget.files ?? [])]);
						e.currentTarget.value = '';
					}}
				/>
			</div>
		</div>

		{#if pieces.length}
			<ul class="mt-4 divide-y divide-border/70 border-y border-border/70">
				{#each pieces as piece, i (piece.id)}
					<li class="flex items-center gap-3 py-2 text-sm">
						<span class="min-w-0 flex-1 truncate text-foreground">{piece.name || 'Untitled'}</span>
						<span class="shrink-0 tabular-nums text-muted-foreground">
							{#if piece.reading}
								{piece.reading.words.toLocaleString('en-US')} words
							{:else if piece.reading === null}
								No prose found
							{:else if failed}
								Not read
							{:else}
								Reading…
							{/if}
						</span>
						<button
							type="button"
							class="shrink-0 rounded p-1 text-muted-foreground hover:bg-muted/60 hover:text-foreground"
							aria-label="Remove {piece.name || 'this piece'}"
							onclick={() => pieces.splice(i, 1)}
						>
							<X class="h-3.5 w-3.5" aria-hidden="true" />
						</button>
					</li>
				{/each}
			</ul>
		{/if}

		<form
			class="mt-4 flex flex-wrap items-center gap-2"
			onsubmit={(e) => {
				e.preventDefault();
				addBlog();
			}}
		>
			<label for="blog" class="sr-only">A blog’s address</label>
			<input
				id="blog"
				type="text"
				inputmode="url"
				bind:value={blogUrl}
				spellcheck="false"
				placeholder="Your blog’s address, such as example.com/blog"
				class="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-lime-500/60 focus:outline-none focus:ring-2 focus:ring-lime-500/30"
			/>
			<button
				type="submit"
				class={button}
				disabled={!blogUrl.trim() || fetching || pieces.length >= MAX_PIECES}
			>
				<Rss class="h-3.5 w-3.5" aria-hidden="true" />
				{fetching ? 'Reading the posts…' : 'Add its posts'}
			</button>
		</form>

		<label for="paste" class="mt-4 block text-sm font-medium text-foreground">
			Paste a piece, or drop files or a folder here
		</label>
		<textarea
			id="paste"
			bind:value={pasted}
			rows="5"
			spellcheck="false"
			placeholder="A post, an essay, a README you wrote…"
			class="mt-2 block w-full resize-y rounded-xl border border-border bg-background p-3 text-sm leading-6 text-foreground placeholder:text-muted-foreground/70 focus:border-lime-500/60 focus:outline-none focus:ring-2 focus:ring-lime-500/30"
		></textarea>
		<div class="mt-3 flex flex-wrap items-center justify-between gap-3">
			<p class="text-xs leading-5 text-muted-foreground" aria-live="polite">
				{#if failed}
					Vale didn’t load. Reload the page to try again. <span class="opacity-80">({failed})</span>
				{:else if problem}
					{problem}
				{:else if demo}
					Add {MIN_PIECES} pieces to start. Each one should be a few hundred words. For a whole blog,
					open its folder or give its address.
				{:else if enough}
					{readings.length} pieces, {words.toLocaleString('en-US')} words. More pieces make a steadier
					voice.
				{:else}
					{readings.length} of {MIN_PIECES} pieces. Each one should be a few hundred words. For a whole
					blog, open its folder or give its address.
				{/if}
			</p>
			<button
				type="button"
				onclick={addPasted}
				disabled={!pasted.trim() || pieces.length >= MAX_PIECES}
				class="inline-flex items-center gap-1.5 rounded-lg bg-lime-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-lime-700 disabled:opacity-40"
			>
				<Plus class="h-4 w-4" aria-hidden="true" />
				Add this piece
			</button>
		</div>
	</section>

	{#if range && held}
		{#if demo}
			<div
				class="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lime-500/40 bg-lime-500/5 px-5 py-4"
			>
				<p class="text-sm text-foreground/90">
					<strong class="font-medium text-foreground">An example.</strong>
					This is what five posts from the Vale blog make. Yours replaces it.
				</p>
				<button
					type="button"
					onclick={sample}
					class="inline-flex items-center gap-1.5 rounded-lg bg-lime-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-lime-700"
				>
					<TextQuote class="h-4 w-4" aria-hidden="true" />
					Try it with these posts
				</button>
			</div>
		{/if}
		<!-- The example is a picture of a result: nothing in it can be used. -->
		<div inert={demo} class={demo ? 'opacity-70' : ''}>
			<!-- 2. The four measures. -->
			<section class="mt-10" aria-labelledby="reads">
				<div class="flex flex-wrap items-end justify-between gap-3">
					<div>
						<h2 id="reads" class={heading}>How it reads</h2>
						<p class="mt-1 text-sm text-foreground/85">
							Four measures of each piece, and the range your voice runs in.
						</p>
					</div>
					<div class="flex items-center gap-1.5" role="group" aria-label="How wide the ranges are">
						{#each WIDTHS as w (w.k)}
							<button
								type="button"
								onclick={() => (k = w.k)}
								aria-pressed={k === w.k}
								class="rounded-lg border px-2.5 py-1 text-xs transition-colors {k === w.k
									? 'border-lime-500/60 bg-lime-500/15 font-medium text-foreground'
									: 'border-border bg-card text-foreground/80 hover:border-lime-500/40'}"
							>
								{w.label}
							</button>
						{/each}
					</div>
				</div>

				<div class="mt-4 overflow-x-auto rounded-2xl border border-border bg-card">
					<table class="w-full min-w-[36rem] text-sm">
						<thead class="border-b border-border/70">
							<tr>
								<th class={th} scope="col">Piece</th>
								{#each MEASURES as m (m.id)}
									<th class="{th} text-right" scope="col">{m.label}</th>
								{/each}
							</tr>
						</thead>
						<tbody class="divide-y divide-border/60">
							{#each read_ as piece, i (piece.id)}
								<tr>
									<th class="max-w-[16rem] truncate px-3 py-2 text-left font-normal" scope="row">
										{piece.name || 'Untitled'}
									</th>
									{#each MEASURES as m (m.id)}
										<td
											class="px-3 py-2 text-right tabular-nums {held[i]?.includes(m.id)
												? 'font-medium text-amber-600 dark:text-amber-400'
												: 'text-foreground/85'}"
										>
											{one(piece.reading![m.id])}
										</td>
									{/each}
								</tr>
							{/each}
						</tbody>
						<tfoot class="border-t border-border bg-muted/40">
							<tr>
								<th class="px-3 py-2.5 text-left font-medium" scope="row">Your voice</th>
								{#each MEASURES as m (m.id)}
									<td class="px-3 py-2.5 text-right font-medium tabular-nums">
										{one(range[m.id].min)} to {one(range[m.id].max)}
									</td>
								{/each}
							</tr>
						</tfoot>
					</table>
				</div>
				<p class="mt-3 text-sm leading-6 text-foreground/85">
					Held out one at a time, {inside} of {readings.length} pieces are inside the ranges of the others.
					{#if inside < readings.length}
						The ones outside are marked.
						{#if !demo}Add more pieces, or pick a looser range.{/if}
					{/if}
					{#if waiting}Still reading the rest…{/if}
				</p>
			</section>

			<!-- 3. The habits. -->
			<section class="mt-10" aria-labelledby="habits">
				<h2 id="habits" class={heading}>Your habits</h2>
				<p class="mt-1 text-sm text-foreground/85">
					How often each one turns up in your writing, per 1,000 words. Tick the ones a draft in
					your voice should never have.
				</p>

				<div class="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
					<div class="overflow-x-auto rounded-2xl border border-border bg-card">
						<table class="w-full text-sm">
							<thead class="border-b border-border/70">
								<tr>
									<th class={th} scope="col">Habit</th>
									<th class="{th} text-right" scope="col">Yours</th>
									{#if contrast}<th class="{th} text-right" scope="col">Other</th>{/if}
									<th class="{th} text-right" scope="col">Ban</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-border/60">
								{#each rows as row (row.habit.name)}
									{@const info = HABITS[row.habit.name]}
									{@const on = choice[row.habit.name] ?? row.verdict?.kind === 'ban'}
									<tr>
										<th class="px-3 py-2 text-left font-normal" scope="row">
											<span class="text-foreground">{info?.label ?? row.habit.name}</span>
											<span class="block text-xs text-muted-foreground">
												{#if row.verdict}
													<span
														class={row.verdict.kind === 'require'
															? 'text-lime-600 dark:text-lime-400'
															: 'text-amber-600 dark:text-amber-400'}>{row.verdict.says}</span
													>
												{:else}
													{info?.example}
												{/if}
											</span>
										</th>
										<td
											class="px-3 py-2 text-right tabular-nums {row.mine
												? 'text-foreground/85'
												: 'text-muted-foreground/60'}">{one(row.mine)}</td
										>
										{#if contrast}
											<td class="px-3 py-2 text-right tabular-nums text-foreground/85">
												{one(row.theirs ?? 0)}
											</td>
										{/if}
										<td class="px-3 py-2 text-right">
											<Checkbox
												checked={on}
												onCheckedChange={(v) => (choice[row.habit.name] = v)}
												aria-label="Ban {info?.label ?? row.habit.name}"
											/>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>

					<div class="lg:sticky lg:top-24 lg:self-start">
						<label for="other" class="block text-sm font-medium text-foreground">
							Writing that isn’t yours
						</label>
						<p class="mt-1 text-xs leading-5 text-muted-foreground">
							Optional. A habit shows only against writing that lacks it. Paste a piece on the same
							subject by someone else, or by an AI assistant, to see which habits set yours apart.
						</p>
						<textarea
							id="other"
							bind:value={other}
							rows="7"
							spellcheck="false"
							placeholder="Paste other writing to compare…"
							class="mt-2 block w-full resize-y rounded-xl border border-border bg-card p-3 text-sm leading-6 text-foreground placeholder:text-muted-foreground/70 focus:border-lime-500/60 focus:outline-none focus:ring-2 focus:ring-lime-500/30"
						></textarea>
						<p class="mt-2 text-xs leading-5 text-muted-foreground" aria-live="polite">
							{#if other.trim() && otherReading?.text !== other}
								Reading…
							{:else if otherReading?.reading}
								{otherReading.reading.words.toLocaleString('en-US')} words compared.
							{:else if otherReading}
								Vale found no prose in it.
							{/if}
						</p>
					</div>
				</div>
			</section>

			<!-- 4. The style. -->
			<section class="mt-10" aria-labelledby="style">
				<h2 id="style" class={heading}>Your style</h2>
				<p class="mt-1 text-sm text-foreground/85">
					{files ? Object.keys(files).length : 0} rules for Vale: the four measures{banned.length
						? `, and ${banned.length === 1 ? 'one habit' : `${banned.length} habits`} to keep out`
						: ''}.
				</p>

				<div class="mt-4 grid gap-6 lg:grid-cols-2">
					<div class="rounded-2xl border border-border bg-card p-5">
						<label for="named" class="block text-sm font-medium text-foreground">Name</label>
						<input
							id="named"
							bind:value={named}
							spellcheck="false"
							class="mt-2 block w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:border-lime-500/60 focus:outline-none focus:ring-2 focus:ring-lime-500/30"
						/>
						<p class="mt-2 text-xs leading-5 text-muted-foreground">
							Name it for yourself or your publication. Letters and digits only.
						</p>
						<ul class="mt-4 space-y-1 font-mono text-xs text-foreground/85">
							<li>.vale.ini</li>
							{#each Object.keys(files ?? {}) as path (path)}
								<li>styles/{path}</li>
							{/each}
						</ul>
						<button
							type="button"
							onclick={download}
							class="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-lime-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-lime-700"
						>
							<Download class="h-4 w-4" aria-hidden="true" />
							Download {name}-voice.zip
						</button>
					</div>

					<div class="min-w-0 rounded-2xl border border-border bg-card p-5">
						<div class="flex items-center justify-between gap-3">
							<span class="font-mono text-sm text-foreground">.vale.ini</span>
							<CopyButton text={ini} />
						</div>
						<pre
							class="mt-3 overflow-x-auto rounded-lg bg-muted/50 p-3 text-xs leading-5 text-foreground/90">{ini}</pre>
						<p class="mt-3 text-xs leading-5 text-muted-foreground">
							Unzip the download into a project and run <code>vale draft.md</code>. In a project
							that already has a <code>.vale.ini</code>, copy the <code>{name}</code> folder into
							its styles and add <code>{name}</code> to <code>BasedOnStyles</code>.
						</p>
					</div>
				</div>
			</section>
		</div>

		<!-- 5. A draft against it. -->
		{#if files && !demo}
			<section class="mt-10" aria-labelledby="draft">
				<h2 id="draft" class={heading}>Hold a draft to it</h2>
				<p class="mb-4 mt-1 text-sm text-foreground/85">
					The same rules, run on a new draft here before you download them.
				</p>
				<Draft {name} {files} />
			</section>
		{/if}
	{:else if pieces.length >= MIN_PIECES && waiting && !failed}
		<p class="mt-6 text-sm text-muted-foreground" aria-live="polite">Measuring with Vale…</p>
	{/if}

	{#snippet about()}
		<h2>What it measures</h2>
		<p>
			Vale reads each piece the way it reads a file in a project, so headings, links, and code are
			handled as markup and only the prose is counted. Four measures come out of each piece:
		</p>
		<ul>
			<li><strong>Reading ease</strong> is the Flesch score. A higher score reads more easily.</li>
			<li><strong>Words per sentence</strong> is the average length of a sentence.</li>
			<li>
				<strong>Sentences per paragraph</strong> is how long you let a paragraph run before you break
				it.
			</li>
			<li><strong>Long words</strong> is the share of words with more than six letters.</li>
		</ul>
		<p>
			The range of a measure is its average across your pieces, plus and minus two standard
			deviations. <strong>Tight</strong> uses one and a half, and <strong>Loose</strong> uses three.
		</p>

		<h2>How to read the check</h2>
		<p>
			Under the table, each piece is held out in turn and compared with the ranges of the others. If
			most pieces land inside, the ranges describe writing they haven’t seen, and they will describe
			your next draft too. If several land outside, the ranges are tighter than your voice: add
			pieces, or pick a looser range.
		</p>

		<h2>What the habits are</h2>
		<p>
			A habit is a small choice you make the same way every time: a contraction, a serial comma, a
			sentence that opens with “But.” The table counts {habits.length} of them. A habit you never have
			is worth a rule only when other writers do have it, which is what the second box is for.
		</p>

		<Formats verb="Add" />

		<h2 id="local">Run it on a whole blog</h2>
		<p>
			This page reads the pieces you give it and can’t fetch a link, since a browser isn’t allowed
			to read most other sites. For a whole blog, run the same measurement on your own machine. It
			is one script from the
			<a href="https://github.com/vale-cli/agent-tools">Vale plugin</a>, and it needs
			<a href="https://docs.vale.sh/topics/installation">Vale</a> and <code>jq</code>. Put your
			posts in a folder, in Markdown or any other format Vale reads, then:
		</p>
		<Shell posix code={data.local} html={data.localHtml} class="my-6" />
		<p>
			The numbers match this page’s, since both take them from Vale. In Claude Code, the plugin runs
			these steps for you: install it with
			<code>/plugin marketplace add vale-cli/agent-tools</code> and
			<code>/plugin install vale@agent-tools</code>, then ask for <code>/vale:voice</code>.
		</p>

		<h2 id="agent">Use it with an agent</h2>
		<p>
			An agent told to “write like me” works from a description, and a description drifts. The style
			is a check: Vale runs it on each draft the agent writes, and the agent revises until the draft
			is inside your ranges and free of the habits you banned.
		</p>
		<ol>
			<li>
				Unzip the download at the root of the project the agent writes in. Vale finds the
				<code>.vale.ini</code> there, and runs the style on Markdown and text files.
			</li>
			<li>
				Put Vale in the agent’s loop. In Claude Code, install the Vale plugin with
				<code>/plugin marketplace add vale-cli/agent-tools</code> and
				<code>/plugin install vale@agent-tools</code>. It lints each file the agent writes and hands
				the alerts back in the same turn.
			</li>
			<li>
				Report every level. The rules of a voice are suggestions and warnings, and the plugin’s hook
				passes on only errors by default. Run <code>/plugin</code> and set
				<strong>Alert level the edit hook reports</strong> to <code>suggestion</code>. Without that
				step, the agent never sees the voice.
			</li>
		</ol>
		<p>
			In Codex, Gemini CLI, or any client that takes an MCP server, add Vale’s own (Vale 3.31.0 or
			later). It gives the agent a <code>lint_text</code> tool to check a draft against the style before
			it saves it:
		</p>
		<Shell code={data.agent} html={data.agentHtml} class="my-6" />
		<p>
			An agent with only a shell can do the same: tell it, in <code>AGENTS.md</code> or the prompt,
			to run <code>vale</code> on each draft and fix what it reports before it hands the draft back.
			The measures are averages over a whole piece, so a short reply may land outside a range that fits
			your posts. Lint the drafts the voice was built for.
		</p>

		<h2>Use the style everywhere you write</h2>
		<p>
			The download is an ordinary Vale style, so the same rules run in your editor and in CI too. To
			check a draft against a voice someone else described, use the
			<a href="/tools/voice-checker">voice checker</a>.
		</p>
	{/snippet}
</ToolPage>
