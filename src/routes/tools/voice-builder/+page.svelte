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
	import CodeBlock from '$lib/components/CodeBlock.svelte';
	import { highlight } from '$lib/highlight-client';
	import Formats from '$lib/components/tools/Formats.svelte';
	import Shell from '$lib/components/term/Shell.svelte';
	import Draft from './Draft.svelte';
	import Strip from './Strip.svelte';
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
		keepCeilings,
		keepFloors,
		KEEP_FLOORS,
		KEEP_SHARES,
		KEEPABLE,
		ASIDES,
		asidesOf,
		unquoted,
		brief,
		usage,
		opposed,
		withKeeps,
		probeConfig,
		probeFiles,
		differences,
		evidence,
		portrait,
		ranges,
		rates,
		read,
		styleConfig,
		styleFiles,
		styleName,
		verdict,
		type Excerpt,
		type Keep,
		type Habit,
		type Reading
	} from '$lib/tools/voice';
	import { AI_DRAFT } from '$lib/tools/voice-contrast';
	import { example, exampleContrast } from '$lib/tools/voice-example';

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

	/** A piece as Vale read it, and where each habit turns up in it. */
	type Measured = { reading: Reading | null; found: Record<string, Excerpt[]> };

	function measure(text: string): Promise<Measured> {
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
			const own = unquoted(text);
			const alerts = await engine.lint(own);
			return alerts
				? { reading: read(alerts), found: evidence(own, alerts) }
				: { reading: null, found: {} };
		});
		queue = run.catch((e) => {
			failed = e instanceof Error ? e.message : String(e);
		});
		return run;
	}
	onDestroy(() => engine?.dispose());

	/** A piece of the writer's own: `reading` is undefined until Vale has read it. */
	type Piece = {
		id: number;
		name: string;
		text: string;
		reading?: Reading | null;
		found?: Record<string, Excerpt[]>;
	};
	const MAX_PIECES = 40;
	let pieces = $state<Piece[]>([]);
	let ids = 0;

	function add(name: string, text: string) {
		if (!text.trim() || pieces.length >= MAX_PIECES) return;
		const id = ++ids;
		pieces.push({ id, name, text });
		measure(text)
			.then(({ reading, found }) => {
				const piece = pieces.find((p) => p.id === id);
				if (piece) {
					piece.reading = reading;
					piece.found = found;
				}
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

	/*
		Writing that isn't the writer's, to see the habits against: an AI
		draft until the writer gives other writing. It is measured only once
		there are pieces of their own, so the example costs no download.
	*/
	let other = $state('');
	let editingOther = $state(false);
	let draftOpen = $state(false);

	// The AI draft as a reader sees it: headings, paragraphs, and list items, without the marks.
	const draftBlocks = AI_DRAFT.split('\n')
		.filter((line) => line.trim())
		.map((line) => {
			const text = line.replace(/^(#+|-)\s+/, '').replace(/\*\*/g, '');
			if (line.startsWith('## ')) return { kind: 'h2', text };
			if (line.startsWith('# ')) return { kind: 'h1', text };
			if (line.startsWith('- ')) return { kind: 'li', text };
			return { kind: 'p', text };
		});
	const otherInput = settled(() => other, 400);
	const otherText = $derived(otherInput.value.trim() ? otherInput.value : AI_DRAFT);
	const ownOther = $derived(otherText !== AI_DRAFT);
	const otherLabel = $derived(ownOther ? 'The other writing' : 'The AI draft');
	let otherMeasured = $state.raw<({ text: string } & Measured) | null>(null);
	$effect(() => {
		const text = otherText;
		if (pieces.length === 0) return;
		measure(text)
			.then((m) => {
				if (text === otherText) otherMeasured = { text, ...m };
			})
			.catch(() => {});
	});

	/*
		Before the first piece, the page shows what it makes: the sample posts as
		Vale read them at build time, so nothing is downloaded to draw it.
	*/
	const EXAMPLE: Piece[] = example.map((e, i) => ({ id: -1 - i, text: '', ...e }));
	const demo = $derived(pieces.length === 0);
	const otherReading = $derived(
		demo ? exampleContrast : otherMeasured?.text === otherText ? otherMeasured.reading : null
	);
	const otherFound = $derived(otherMeasured?.text === otherText ? otherMeasured.found : {});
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
	const contrast = $derived(otherReading ? rates([otherReading]) : null);
	// A habit of the writer's own, kept: the style reports a long draft with too few or too many.
	let keepShare = $state(0.6);
	let keepAt = $state(0.5);
	const keepFloor = $derived<Record<string, number>>(
		enough ? keepFloors(readings, keepShare, keepAt) : {}
	);
	const keepCeiling = $derived<Record<string, number>>(
		enough ? keepCeilings(readings, keepShare) : {}
	);
	const keepable = (name: string) => (keepFloor[name] ?? 0) > 0;
	// What sets the two apart, before the writer's kept habits join it.
	const apartVerdicts = $derived(
		contrast
			? opposed(
					Object.fromEntries(
						habits.map((h) => [h.name, verdict(rate[h.name] ?? 0, contrast[h.name] ?? 0)])
					)
				)
			: {}
	);
	const verdicts = $derived(contrast ? withKeeps(apartVerdicts, keepFloor) : {});
	const rows = $derived(
		habits
			.map((habit) => ({
				habit,
				mine: rate[habit.name] ?? 0,
				theirs: contrast ? (contrast[habit.name] ?? 0) : null,
				verdict: verdicts[habit.name] ?? null
			}))
			.sort(
				(a, b) =>
					Math.max(b.mine, b.theirs ?? 0) - Math.max(a.mine, a.theirs ?? 0) ||
					a.habit.name.localeCompare(b.habit.name)
			)
	);
	type Row = (typeof rows)[number];

	// The habits by what they say about the voice; a habit and its opposite sit together.
	const GROUPS = [
		{ id: 'ban', label: 'Never in yours', hint: 'Banned in the style unless you untick them.' },
		{
			id: 'require',
			label: 'Yours',
			hint: 'Kept in the style: a long draft with too few or too many is reported.'
		},
		{ id: 'consider', label: 'Rare in yours', hint: 'Tick one to ban it too.' },
		{ id: 'none', label: 'No clear difference', hint: '' }
	] as const;
	const grouped = $derived.by(() => {
		const out: Record<string, Row[]> = { ban: [], require: [], consider: [], none: [] };
		for (const row of rows) out[row.verdict?.kind ?? 'none'].push(row);
		for (const list of Object.values(out)) {
			for (let i = 0; i < list.length; i++) {
				const opposite = HABITS[list[i].habit.name]?.opposite;
				const j = list.findIndex((r, n) => n > i + 1 && r.habit.name === opposite);
				if (j > 0) list.splice(i + 1, 0, ...list.splice(j, 1));
			}
		}
		return out;
	});
	let showAll = $state(false);
	let opened = $state<string | null>(null);

	// Where a habit turns up in the writer's pieces: a few, from as many pieces as have it.
	const mineFound = $derived.by(() => {
		const out: Record<string, { piece: string; excerpt: Excerpt }[]> = {};
		for (const p of pieces) {
			for (const [name, list] of Object.entries(p.found ?? {})) {
				const all = (out[name] ??= []);
				if (all.length < 3) all.push({ piece: p.name || 'Untitled', excerpt: list[0] });
			}
		}
		return out;
	});

	const words_ = $derived(range ? portrait(readings, rate) : []);
	const apart = $derived(
		range && otherReading && contrast
			? differences(readings, range, otherReading, rate, contrast, apartVerdicts)
			: []
	);
	let showNumbers = $state(false);
	let tab = $state<'editor' | 'agent'>('agent');

	// What the writer ticked or unticked; the rest follow the verdicts.
	let choice = $state<Record<string, boolean>>({});
	const banned = $derived(
		rows
			.filter((r) => r.verdict?.kind !== 'require')
			.filter((r) => choice[r.habit.name] ?? r.verdict?.kind === 'ban')
			.map((r) => r.habit)
	);

	let keepChoice = $state<Record<string, boolean>>({});
	const kept = $derived<Keep[]>(
		rows
			.filter((r) => r.verdict?.kind === 'require' && keepable(r.habit.name))
			.filter((r) => keepChoice[r.habit.name] ?? true)
			.map((r) => ({
				name: r.habit.name,
				min: keepFloor[r.habit.name],
				max: keepCeiling[r.habit.name],
				example: usage(mineFound[r.habit.name]?.map((m) => m.excerpt))
			}))
	);

	let named = $state('House');
	const name = $derived(styleName(named));
	const files = $derived(range ? styleFiles(name, range, banned, kept) : null);
	let withVoices = $state(true);
	const ini = $derived(styleConfig(name, 'styles', withVoices));
	// The voice in words, for the agent to read before it writes.
	const briefText = $derived(
		range
			? brief(
					name,
					readings,
					range,
					rate,
					banned,
					kept,
					Object.fromEntries(
						Object.entries(mineFound).map(([habit, list]) => [habit, list.map((m) => m.excerpt)])
					),
					asidesOf(readings, keepShare)
				)
			: null
	);

	// The blog's highlighter, run here as the name changes; plain text until it loads.
	let highlighted = $state<{ text: string; html: string } | null>(null);
	$effect(() => {
		const text = ini.trimEnd();
		highlight(text, 'ini').then((html) => {
			if (text === ini.trimEnd()) highlighted = { text, html };
		});
	});
	const iniHtml = $derived(
		highlighted?.text === ini.trimEnd()
			? highlighted.html
			: `<pre class="shiki"><code>${ini.trimEnd().replace(/&/g, '&amp;').replace(/</g, '&lt;')}</code></pre>`
	);

	function download() {
		if (!files) return;
		const all: Record<string, string> = { '.vale.ini': ini };
		for (const [path, text] of Object.entries(files)) all[`styles/${path}`] = text;
		if (briefText) all[`styles/${name}/Brief.md`] = briefText;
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
			a: 'A habit shows only against writing that lacks it. If you never use a semicolon, that says something only once it is clear that other writers on the same subject do. Until you paste a piece by someone else, the page compares your writing with a draft from an AI assistant, and suggests which habits to ban.'
		},
		{
			q: 'What do I do with the style?',
			a: 'Give it to the agent that writes for you. The download is a style for Vale, an open-source linter for prose. Vale runs on each draft the agent writes, and each rule says what is off and which way to move it, so the agent revises until the draft sounds like you. The tabs under “Your style” have the steps. The same style runs in your editor and in CI.'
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
	<div class="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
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
							<span class="min-w-0 flex-1 truncate text-foreground">{piece.name || 'Untitled'}</span
							>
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
						Vale didn’t load. Reload the page to try again. <span class="opacity-80"
							>({failed})</span
						>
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

		<!-- 2. What the pieces are compared with. -->
		<section
			class="flex flex-col rounded-2xl border border-violet-500/30 bg-card p-5 shadow-sm"
			aria-labelledby="compare"
		>
			<div class="flex items-center justify-between gap-2">
				<h2 id="compare" class={heading}>Compared with</h2>
				{#if ownOther}
					<button
						type="button"
						class={button}
						onclick={() => {
							other = '';
							editingOther = false;
						}}
					>
						Use the AI draft
					</button>
				{/if}
			</div>
			<p class="mt-1 text-xs leading-5 text-muted-foreground">
				A habit shows only against writing that lacks it. Until you give it other writing, your
				pieces are compared with a draft from an AI assistant.
			</p>
			{#if editingOther || ownOther}
				<label for="other" class="sr-only">Writing that isn’t yours</label>
				<textarea
					id="other"
					bind:value={other}
					rows="9"
					spellcheck="false"
					placeholder="Paste a piece on the same subject by someone else, or by an AI assistant…"
					class="mt-3 block w-full flex-1 resize-y rounded-xl border border-border bg-background p-3 text-sm leading-6 text-foreground placeholder:text-muted-foreground/70 focus:border-violet-500/60 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
				></textarea>
			{:else}
				<div
					class="relative mt-3 flex-1 overflow-hidden rounded-xl border border-border bg-background px-4 py-3 {draftOpen
						? ''
						: 'max-h-64'}"
				>
					<div class="space-y-2 text-sm leading-6 text-foreground/85">
						{#each draftBlocks as b, i (i)}
							{#if b.kind === 'h1'}
								<p class="text-base font-semibold text-foreground">{b.text}</p>
							{:else if b.kind === 'h2'}
								<p class="pt-1 font-medium text-foreground">{b.text}</p>
							{:else if b.kind === 'li'}
								<p class="pl-4 -indent-3">• {b.text}</p>
							{:else}
								<p>{b.text}</p>
							{/if}
						{/each}
					</div>
					{#if !draftOpen}
						<div
							class="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-background to-transparent"
						></div>
					{/if}
				</div>
				<div class="mt-3 flex flex-wrap gap-2">
					<button type="button" class={button} onclick={() => (draftOpen = !draftOpen)}>
						{draftOpen ? 'Show less' : 'Read it all'}
					</button>
					<button type="button" class={button} onclick={() => (editingOther = true)}>
						Paste other writing
					</button>
				</div>
			{/if}
			<p class="mt-2 text-xs leading-5 text-muted-foreground" aria-live="polite">
				{#if ownOther && !demo && !otherReading && otherMeasured?.text === otherText}
					Vale found no prose in it.
				{:else if ownOther && !demo && !otherReading}
					Reading…
				{:else if otherReading}
					{otherReading.words.toLocaleString('en-US')} words.
				{/if}
			</p>
		</section>
	</div>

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
			<!-- 3. The voice, in words. -->
			<section
				class="mt-10 grid gap-6 rounded-2xl border border-border bg-card p-6 shadow-sm lg:grid-cols-2"
				aria-labelledby="voice"
			>
				<div>
					<h2
						id="voice"
						class="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground"
					>
						Your voice
					</h2>
					<p class="mt-2 text-xl leading-8 text-foreground">
						{words_.join(', ').replace(/^./, (c) => c.toUpperCase())}.
					</p>
					<p class="mt-3 text-xs leading-5 text-muted-foreground">
						From {readings.length} pieces and {words.toLocaleString('en-US')} words.
					</p>
				</div>
				<div>
					<h3 class="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">
						Apart from {otherLabel.replace(/^The /, 'the ')}
					</h3>
					{#if apart.length}
						<ul class="mt-2 divide-y divide-border/60">
							{#each apart as d (d.label)}
								<li class="flex items-baseline justify-between gap-3 py-1.5 text-sm">
									<span class="text-foreground">{d.label}</span>
									<span class="shrink-0 tabular-nums text-muted-foreground">
										<span class="font-medium text-foreground">{one(d.mine)}</span>
										against {one(d.theirs)}
										<span class="text-xs"
											>{d.unit === 'per 1,000 words' ? 'per 1,000' : d.unit}</span
										>
									</span>
								</li>
							{/each}
						</ul>
					{:else if otherReading}
						<p class="mt-2 text-sm text-foreground/85">
							Nothing clear. The two read alike on every measure and habit here.
						</p>
					{:else}
						<p class="mt-2 text-sm text-muted-foreground">Reading it with Vale…</p>
					{/if}
				</div>
			</section>

			<!-- 4. The four measures. -->
			<section class="mt-10" aria-labelledby="reads">
				<div class="flex flex-wrap items-end justify-between gap-3">
					<div>
						<h2 id="reads" class={heading}>How it reads</h2>
						<p class="mt-1 text-sm text-foreground/85">
							Each dot is one of your pieces. The band is the range your voice runs in.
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

				<div class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
					<span class="inline-flex items-center gap-1.5">
						<span class="h-2.5 w-2.5 rounded-full bg-lime-600"></span> Your pieces
					</span>
					<span class="inline-flex items-center gap-1.5">
						<span class="h-2.5 w-2.5 rotate-45 bg-violet-600 dark:bg-violet-500"></span>
						{otherLabel}
					</span>
					<span class="inline-flex items-center gap-1.5">
						<span class="h-3 w-3 rounded-full border-2 border-amber-600 dark:border-amber-400"
						></span>
						Outside the range of the others
					</span>
				</div>

				<div class="mt-4 grid gap-4 sm:grid-cols-2">
					{#each MEASURES as m (m.id)}
						<Strip
							label={m.label}
							unit={m.unit}
							range={range[m.id]}
							pieces={read_.map((p, i) => ({
								name: p.name || 'Untitled',
								value: p.reading![m.id],
								out: held[i]?.includes(m.id) ?? false
							}))}
							other={otherReading ? otherReading[m.id] : null}
							{otherLabel}
						/>
					{/each}
				</div>

				<div class="mt-3 flex flex-wrap items-baseline justify-between gap-3">
					<p class="text-sm leading-6 text-foreground/85">
						Held out one at a time, {inside} of {readings.length} pieces are inside the ranges of the
						others.
						{#if inside < readings.length && !demo}Add more pieces, or pick a looser range.{/if}
						{#if waiting}Still reading the rest…{/if}
					</p>
					<button
						type="button"
						class={button}
						aria-expanded={showNumbers}
						onclick={() => (showNumbers = !showNumbers)}
					>
						{showNumbers ? 'Hide the numbers' : 'Show the numbers'}
					</button>
				</div>

				{#if showNumbers}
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
								{#if otherReading}
									<tr>
										<th class="px-3 py-2.5 text-left font-normal" scope="row">{otherLabel}</th>
										{#each MEASURES as m (m.id)}
											<td class="px-3 py-2.5 text-right tabular-nums text-foreground/85">
												{one(otherReading[m.id])}
											</td>
										{/each}
									</tr>
								{/if}
							</tfoot>
						</table>
					</div>
				{/if}
			</section>

			<!-- 5. The habits. -->
			<section class="mt-10" aria-labelledby="habits">
				<h2 id="habits" class={heading}>Your habits</h2>
				<p class="mt-1 text-sm text-foreground/85">
					How often each one turns up, per 1,000 words, in your writing and in {otherLabel.replace(
						/^The /,
						'the '
					)}. Open one to see where.
				</p>

				<div
					class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border border-border bg-card px-4 py-3 text-xs"
				>
					<span class="font-medium uppercase tracking-[0.08em] text-muted-foreground">
						Keeping yours
					</span>
					{#each [{ label: 'Keep a habit found in', options: KEEP_SHARES.map( (o) => ({ value: o.share, label: o.label }) ), get: () => keepShare, set: (v: number) => (keepShare = v) }, { label: 'Ask a draft for', options: KEEP_FLOORS.map( (o) => ({ value: o.at, label: o.label }) ), get: () => keepAt, set: (v: number) => (keepAt = v) }] as setting (setting.label)}
						<div
							class="flex flex-wrap items-center gap-1.5"
							role="group"
							aria-label={setting.label}
						>
							<span class="mr-1 text-foreground/85">{setting.label}</span>
							{#each setting.options as o (o.value)}
								<button
									type="button"
									onclick={() => setting.set(o.value)}
									aria-pressed={setting.get() === o.value}
									class="rounded-lg border px-2.5 py-1 transition-colors {setting.get() === o.value
										? 'border-lime-500/60 bg-lime-500/15 font-medium text-foreground'
										: 'border-border bg-background text-foreground/80 hover:border-lime-500/40'}"
								>
									{o.label}
								</button>
							{/each}
						</div>
					{/each}
				</div>

				<div class="mt-4 space-y-6">
					{#each GROUPS as g (g.id)}
						{@const list = grouped[g.id]}
						{#if list.length && (g.id !== 'none' || showAll)}
							<div>
								<div class="flex items-baseline justify-between gap-3">
									<h3 class="text-sm font-medium text-foreground">
										{g.label} <span class="font-normal text-muted-foreground">{list.length}</span>
									</h3>
									{#if g.hint}<p class="text-xs text-muted-foreground">{g.hint}</p>{/if}
								</div>
								<ul class="mt-2 divide-y divide-border/60 rounded-2xl border border-border bg-card">
									{#each list as row (row.habit.name)}
										{@const info = HABITS[row.habit.name]}
										{@const on = choice[row.habit.name] ?? row.verdict?.kind === 'ban'}
										{@const top = Math.max(row.mine, row.theirs ?? 0, 0.1)}
										{@const isOpen = opened === row.habit.name}
										{@const mine = mineFound[row.habit.name] ?? []}
										{@const theirs = otherFound[row.habit.name] ?? []}
										<li>
											<div class="flex items-center gap-3 px-4 py-2.5">
												<button
													type="button"
													class="min-w-0 flex-1 text-left"
													aria-expanded={isOpen}
													onclick={() => (opened = isOpen ? null : row.habit.name)}
												>
													<span class="block text-sm text-foreground">
														{info?.label ?? row.habit.name}
													</span>
													<span class="block truncate text-xs text-muted-foreground">
														{#if row.verdict?.kind === 'ban' && row.verdict.says.includes('opposite')}
															Your writing does the opposite
														{:else if g.id === 'require' && keepable(row.habit.name)}
															{one(keepFloor[row.habit.name])} to {one(
																Math.max(keepCeiling[row.habit.name], keepFloor[row.habit.name])
															)} per 1,000 words
														{:else if g.id === 'require' && info?.opposite}
															Kept by banning its opposite
														{:else if g.id === 'require'}
															{!info?.count
																? 'No rule: Vale doesn’t count this one'
																: KEEPABLE.includes(row.habit.name)
																	? 'Not in enough of your pieces for a rule'
																	: ASIDES.includes(row.habit.name)
																		? 'In the brief, with your examples: no rate to pad toward'
																		: 'No rule: how often follows the subject'}
														{:else}
															{info?.example}
														{/if}
													</span>
												</button>
												<div class="hidden w-40 shrink-0 space-y-1 sm:block" aria-hidden="true">
													<div class="flex items-center gap-2">
														<div class="h-1.5 flex-1 rounded-full bg-muted/60">
															<div
																class="h-1.5 rounded-full bg-lime-600"
																style="width: {(row.mine / top) * 100}%"
															></div>
														</div>
													</div>
													{#if row.theirs != null}
														<div class="flex items-center gap-2">
															<div class="h-1.5 flex-1 rounded-full bg-muted/60">
																<div
																	class="h-1.5 rounded-full bg-violet-600 dark:bg-violet-500"
																	style="width: {(row.theirs / top) * 100}%"
																></div>
															</div>
														</div>
													{/if}
												</div>
												<div class="w-20 shrink-0 text-right text-xs tabular-nums leading-5">
													<span class="block text-foreground"
														><span class="sr-only">Yours: </span>{one(row.mine)}</span
													>
													{#if row.theirs != null}
														<span class="block text-muted-foreground"
															><span class="sr-only">{otherLabel}: </span>{one(row.theirs)}</span
														>
													{/if}
												</div>
												{#if g.id !== 'require'}
													<Checkbox
														checked={on}
														onCheckedChange={(v) => (choice[row.habit.name] = v)}
														aria-label="Ban {info?.label ?? row.habit.name}"
													/>
												{:else if keepable(row.habit.name)}
													<Checkbox
														checked={keepChoice[row.habit.name] ?? true}
														onCheckedChange={(v) => (keepChoice[row.habit.name] = v)}
														aria-label="Keep {info?.label ?? row.habit.name}"
													/>
												{:else}
													<span
														class="h-4 w-4 shrink-0"
														title={ASIDES.includes(row.habit.name)
															? 'Shown in the brief, with your examples, and not asked for as a rate'
															: info?.count && !KEEPABLE.includes(row.habit.name)
																? 'How often follows the subject, so no draft is asked for it'
																: info?.count
																	? 'Not in enough of your pieces to ask a draft for'
																	: info?.opposite
																		? 'Kept by banning its opposite'
																		: 'Vale has no count for this one yet'}
													></span>
												{/if}
											</div>
											{#if isOpen}
												<div
													class="grid gap-4 border-t border-border/60 bg-muted/20 px-4 py-3 sm:grid-cols-2"
												>
													<div>
														<p class="text-xs font-medium text-foreground">In yours</p>
														{#if mine.length}
															<ul class="mt-1.5 space-y-2">
																{#each mine as m, i (i)}
																	<li class="text-xs leading-5 text-foreground/85">
																		<span class="block text-muted-foreground">{m.piece}</span>
																		{m.excerpt.before}<mark
																			class="rounded-sm bg-lime-500/25 px-0.5 text-foreground"
																			>{m.excerpt.match}</mark
																		>{m.excerpt.after}
																	</li>
																{/each}
															</ul>
														{:else}
															<p class="mt-1.5 text-xs text-muted-foreground">Not once.</p>
														{/if}
													</div>
													<div>
														<p class="text-xs font-medium text-foreground">
															In {otherLabel.replace(/^The /, 'the ')}
														</p>
														{#if theirs.length}
															<ul class="mt-1.5 space-y-2">
																{#each theirs as m, i (i)}
																	<li class="text-xs leading-5 text-foreground/85">
																		{m.before}<mark
																			class="rounded-sm bg-violet-500/25 px-0.5 text-foreground"
																			>{m.match}</mark
																		>{m.after}
																	</li>
																{/each}
															</ul>
														{:else}
															<p class="mt-1.5 text-xs text-muted-foreground">Not once.</p>
														{/if}
													</div>
												</div>
											{/if}
										</li>
									{/each}
								</ul>
							</div>
						{/if}
					{/each}
					{#if grouped.none.length}
						<button
							type="button"
							class={button}
							aria-expanded={showAll}
							onclick={() => (showAll = !showAll)}
						>
							{showAll
								? 'Hide the habits with no clear difference'
								: `Show ${grouped.none.length} habits with no clear difference`}
						</button>
					{/if}
				</div>
			</section>

			<!-- 6. The style. -->
			<section
				class="mt-10 rounded-2xl border border-lime-500/40 bg-card p-6 shadow-sm"
				aria-labelledby="style"
			>
				<div class="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
					<div>
						<h2 id="style" class={heading}>Your style</h2>
						<p class="mt-1 text-sm text-foreground/85">
							{files ? Object.keys(files).length : 0} rules for Vale: the four measures{banned.length
								? `, ${banned.length === 1 ? 'one habit' : `${banned.length} habits`} to keep out`
								: ''}{kept.length
								? `, and ${kept.length === 1 ? 'one' : kept.length} of your own to keep`
								: ''}.
						</p>
						<label for="named" class="mt-5 block text-sm font-medium text-foreground">Name</label>
						<input
							id="named"
							bind:value={named}
							spellcheck="false"
							class="mt-2 block w-full rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm text-foreground focus:border-lime-500/60 focus:outline-none focus:ring-2 focus:ring-lime-500/30"
						/>
						<p class="mt-2 text-xs leading-5 text-muted-foreground">
							Name it for yourself or your publication. Letters and digits only.
						</p>
						<label class="mt-4 flex items-start gap-2.5 text-sm text-foreground">
							<Checkbox
								checked={withVoices}
								onCheckedChange={(v) => (withVoices = v)}
								class="mt-0.5"
							/>
							<span>
								Add <a href="/blog/voices" class="underline">Voices</a>
								<span class="block text-xs leading-5 text-muted-foreground">
									Your style holds an agent’s draft to how you write. Voices holds it to general
									rules: the phrases AI drafts lean on, like “It isn’t X. It’s Y.”
								</span>
							</span>
						</label>
						<button
							type="button"
							onclick={download}
							class="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-lime-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-lime-700"
						>
							<Download class="h-4 w-4" aria-hidden="true" />
							Download {name}-voice.zip
						</button>
						<ul class="mt-4 space-y-1 font-mono text-xs text-muted-foreground">
							<li>.vale.ini</li>
							<li>styles/{name}/Brief.md</li>
							{#each Object.keys(files ?? {}) as path (path)}
								<li>styles/{path}</li>
							{/each}
						</ul>
					</div>

					<div class="min-w-0">
						<div
							class="flex gap-1 border-b border-border"
							role="tablist"
							aria-label="Where to use it"
						>
							{#each [{ id: 'agent', label: 'An agent' }, { id: 'editor', label: 'Editor and CI' }] as t (t.id)}
								<button
									type="button"
									role="tab"
									aria-selected={tab === t.id}
									onclick={() => (tab = t.id as 'editor' | 'agent')}
									class="-mb-px border-b-2 px-3 py-2 text-sm transition-colors {tab === t.id
										? 'border-lime-500 font-medium text-foreground'
										: 'border-transparent text-muted-foreground hover:text-foreground'}"
								>
									{t.label}
								</button>
							{/each}
						</div>

						<div role="tabpanel" class="pt-4">
							{#if tab === 'editor'}
								<p class="font-mono text-sm text-foreground">.vale.ini</p>
								<CodeBlock html={iniHtml} code={ini} class="mt-3" />
								<p class="mt-3 text-sm leading-6 text-foreground/85">
									Unzip the download into a project{#if withVoices}, run <code>vale sync</code> once
										to fetch Voices,{/if} and run <code>vale draft.md</code>, in a terminal, in your
									editor, or in CI. In a project that already has a
									<code>.vale.ini</code>, copy the <code>{name}</code> folder into its styles and
									add
									<code>{name}</code> to <code>BasedOnStyles</code>.
								</p>
							{:else}
								<ol class="list-decimal space-y-2 pl-5 text-sm leading-6 text-foreground/85">
									<li>
										Unzip the download at the root of the project the agent writes in{#if withVoices},
											and run <code>vale sync</code> there once to fetch Voices{/if}.
									</li>
									<li>
										Add the brief to the file your agent reads, such as <code>CLAUDE.md</code> or
										<code>AGENTS.md</code>:
										<code
											>cat {withVoices ? 'styles/Voices/Brief.md ' : ''}styles/{name}/Brief.md
											&gt;&gt; CLAUDE.md</code
										>. It describes your voice in words, with your own sentences as examples, so the
										first draft starts close.
									</li>
									<li>
										In Claude Code, install the Vale plugin with
										<code>/plugin marketplace add vale-cli/agent-tools</code> and
										<code>/plugin install vale@agent-tools</code>. It lints each file the agent
										writes and hands the alerts back in the same turn.
									</li>
									<li>
										Run <code>/plugin</code> and set
										<strong>Alert level the edit hook reports</strong> to <code>suggestion</code>.
										The rules of a voice are suggestions and warnings, and the hook passes on only
										errors by default.
									</li>
								</ol>
								<p class="mt-4 text-sm leading-6 text-foreground/85">
									In Codex, Gemini CLI, or any client that takes an MCP server, add Vale’s own (Vale
									3.31.0 or later). It gives the agent a <code>lint_text</code> tool to check a draft
									against the style:
								</p>
								<Shell code={data.agent} html={data.agentHtml} class="my-4" />
								<p class="text-sm leading-6 text-foreground/85">
									With only a shell, tell the agent in <code>AGENTS.md</code> to run
									<code>vale</code> on each draft and fix what it reports. The measures are averages
									over a whole piece, so lint drafts the length of the ones you added.
								</p>
							{/if}
						</div>
					</div>
				</div>
			</section>
		</div>

		<!-- 7. A draft against it. -->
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
			is worth a rule only when other writers do have it, which is what “Compared with” is for. Until
			you give it other writing, the page uses a draft from an AI assistant. A habit that is yours, that
			Vale counts itself, such as semicolons or “you,” and that turns up in enough of your pieces is
			kept the other way: the style reports a draft long enough to have it that has too few or too many.
		</p>

		<h2 id="agent">How it guides an agent</h2>
		<p>
			The style isn’t for checking your own writing. It’s for a draft an agent writes for you. Vale
			runs on the draft, and each rule that reports tells the agent which way to move it: shorter
			sentences, more contractions, fewer long words. The agent revises and Vale runs again, until
			nothing is reported.
		</p>
		<p>
			The download has two parts. <code>Brief.md</code> describes your voice in words, with your own
			sentences as examples, and the agent reads it before it writes. The rules check what it wrote.
			A draft written toward a voice needs less repair than one pushed into it afterward, and a habit
			added to reach a count reads as padding.
		</p>
		<p>
			A kept habit asks a draft for your typical rate, and for no more than your heaviest pieces
			have. Its message quotes a sentence of yours with the habit in it, so the agent sees how you
			use it and not only how often. How often you say “I,” “we,” or “you” is left out, since that
			follows the subject. So are asides, questions, and exclamation marks: each carries words of
			its own, and one added to reach a count reads as padding. The brief shows yours instead.
		</p>
		<p>
			Your style covers what is yours. <a href="/blog/voices">Voices</a> covers what is nobody’s:
			the phrases a machine-written draft leans on, such as “It isn’t X. It’s Y.” With
			<strong>Add Voices</strong> ticked, both run on every draft. The
			<a href="/blog/voices">Voices post</a> runs one draft through each of its voices, and shows the
			loop an agent works in.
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

		<h2>Use the style everywhere you write</h2>
		<p>
			The download is an ordinary Vale style, so the same rules run in your editor, in CI, and on
			what an agent writes: the tabs under <a href="#style">Your style</a> have the steps. To check
			a draft against a voice someone else described, use the
			<a href="/tools/voice-checker">voice checker</a>.
		</p>
	{/snippet}
</ToolPage>
