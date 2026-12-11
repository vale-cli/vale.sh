<script lang="ts">
	// One family's excerpts, as Vale read them. The select picks the format;
	// each planted word is marked with what Vale did with it: a misspelling in
	// prose reported, or a word in code left alone. The excerpt wraps rather
	// than scrolls, so a phone shows all of a line.
	//
	// The syntax colors come from script/spelling-tokens.mjs, which runs
	// shiki over the excerpts at build time; each line's tokens are laid
	// under its marker spans here, split where a marker starts or ends
	// inside a token.
	import type { Sample, Span, Tool } from '$lib/data/spelling';
	import allSamples from '$lib/data/spelling-samples.json';
	import tokens from '$lib/data/spelling-tokens.json';

	import Figure from './Figure.svelte';
	import * as Select from '$lib/components/ui/select';

	let { family, caption }: { family: Sample['family']; caption?: string } = $props();

	const samples = (allSamples as Sample[]).filter((s) => s.family === family);
	let format = $state(samples[0].id);
	const tool: Tool = 'vale';

	const sample = $derived(samples.find((s) => s.id === format) ?? samples[0]);

	type Tok = { t: string; l: string; d: string };
	type Piece = { text: string; light: string; dark: string; span?: Span };

	// Lays a line's tokens under its spans: a piece is the run of one token
	// inside one span (or outside any), so both can style it.
	const merge = (spans: Span[], toks: Tok[]): Piece[] => {
		const pieces: Piece[] = [];
		let s = 0; // index into spans
		let sAt = 0; // offset of spans[s] in the line
		let at = 0; // offset of the current token
		for (const tok of toks) {
			let from = at;
			const to = at + tok.t.length;
			while (from < to) {
				while (s < spans.length && sAt + spans[s].text.length <= from) {
					sAt += spans[s].text.length;
					s++;
				}
				const span = spans[s];
				const end = span ? Math.min(to, sAt + span.text.length) : to;
				pieces.push({
					text: tok.t.slice(from - at, end - at),
					light: tok.l,
					dark: tok.d,
					span: span?.kind ? span : undefined
				});
				from = end;
			}
			at = to;
		}
		return pieces;
	};

	const lines = $derived(
		sample.lines.map((spans, i) =>
			merge(spans, (tokens as Record<string, Tok[][]>)[sample.id]?.[i] ?? [])
		)
	);

	const verdictOf = (span: Span, t: Tool) => {
		const hit = span.by?.includes(t);
		if (span.kind === 'prose') return hit ? 'found' : 'missed';
		return hit ? 'leaked' : 'skipped';
	};
	const tone: Record<string, string> = {
		found: 'rounded-sm bg-lime-500/25 ring-1 ring-lime-500/70',
		leaked: 'rounded-sm bg-rose-500/25 ring-1 ring-rose-500/70',
		missed: 'underline decoration-amber-500 decoration-dotted decoration-2 underline-offset-4',
		skipped: 'rounded-sm outline-dashed outline-1 outline-muted-foreground/40'
	};
	const label: Record<string, string> = {
		found: 'reported, in prose',
		leaked: 'reported, in code',
		missed: 'missed, in prose',
		skipped: 'code, left alone'
	};

	// One note per marker on a line, for the margin: what the word is, and
	// what this tool did with it.
	type Note = { word: string; verdict: string; text: string };
	const noteText = (span: Span, verdict: string) => {
		const where = span.what ?? '';
		if (verdict === 'found') return 'typo, reported';
		if (verdict === 'missed') return 'typo, missed';
		if (verdict === 'leaked') return `${where}: reported as a typo`;
		return `${where}: left alone`;
	};
	const notes = $derived(
		sample.lines.map((spans) =>
			spans
				.filter((sp) => sp.kind)
				.map((sp): Note => {
					const v = verdictOf(sp, tool);
					return { word: sp.text, verdict: v, text: noteText(sp, v) };
				})
		)
	);
	const noteTone: Record<string, string> = {
		found: 'text-lime-700 dark:text-lime-400',
		leaked: 'text-rose-600 dark:text-rose-400',
		missed: 'text-amber-700 dark:text-amber-400',
		skipped: 'text-muted-foreground'
	};
	const noteMark: Record<string, string> = { found: '✓', leaked: '✗', missed: '!', skipped: '·' };

	const tally = (t: Tool) => {
		let found = 0,
			prose = 0,
			skipped = 0;
		for (const line of sample.lines) {
			for (const s of line) {
				if (s.kind === 'prose') {
					prose++;
					if (s.by?.includes(t)) found++;
				} else if (s.kind === 'code' && !s.by?.includes(t)) {
					skipped++;
				}
			}
		}
		return { found, prose, skipped };
	};
</script>

<Figure {caption} hint="Pick a format to see what Vale reported in its excerpt.">
	{@const now = tally(tool)}
	<div class="mb-2 flex flex-wrap items-center justify-between gap-2">
		<p class="text-sm" aria-live="polite">
			Vale found
			<span class="font-medium text-lime-700 dark:text-lime-400"
				>{now.found} of {now.prose} misspellings</span
			>
			and left
			<span class="font-medium">{now.skipped} {now.skipped === 1 ? 'word' : 'words'} of code</span> alone.
		</p>
		<div class="flex items-center gap-1.5 text-[11px] text-muted-foreground">
			<span class="hidden sm:inline" aria-hidden="true">Format</span>
			<Select.Root type="single" value={format} onValueChange={(v) => (format = v)}>
				<Select.Trigger
					aria-label="Format"
					class="h-7 w-auto gap-1.5 px-2 font-mono text-[11px] text-foreground"
				>
					{sample.label}
				</Select.Trigger>
				<Select.Content>
					<Select.Group>
						{#each samples as s (s.id)}
							<Select.Item value={s.id} label={s.label} class="font-mono text-xs" />
						{/each}
					</Select.Group>
				</Select.Content>
			</Select.Root>
		</div>
	</div>
	<div class="excerpt rounded-lg border bg-card p-4 font-mono text-[12px] leading-relaxed">
		{#each lines as pieces, i (i)}
			<div class="grid grid-cols-[minmax(0,1fr)] gap-x-4 md:grid-cols-[minmax(0,1fr)_14rem]">
				<div class="flex">
					<span class="w-7 shrink-0 select-none pr-3 text-right text-muted-foreground/50"
						>{i + 1}</span
					>
					<span class="min-w-0 whitespace-pre-wrap break-words"
						>{#each pieces as p, j (j)}{#if p.span}{@const st = verdictOf(p.span, tool)}<mark
									class="bg-transparent text-inherit {tone[st]}"
									title="{label[st]}: {p.span.what}"
									><span class="tok" style="--l:{p.light};--d:{p.dark}">{p.text}</span></mark
								>{:else}<span class="tok" style="--l:{p.light};--d:{p.dark}">{p.text}</span
								>{/if}{/each}{#if pieces.length === 0}{' '}{/if}</span
					>
				</div>
				<!-- The margin: what each marked word on this line is, and the verdict. -->
				{#if notes[i].length}
					<ul
						class="mb-1 ml-7 space-y-0.5 font-sans text-[11px] leading-4 md:mb-0 md:ml-0 md:border-l md:border-border md:pl-3"
					>
						{#each notes[i] as n, k (k)}
							<li class={noteTone[n.verdict]}>
								<span aria-hidden="true">{noteMark[n.verdict]}</span>
								<span class="font-mono">{n.word}</span> <span class="opacity-80">{n.text}</span>
							</li>
						{/each}
					</ul>
				{:else}
					<div class="hidden md:block md:border-l md:border-border"></div>
				{/if}
			</div>
		{/each}
	</div>
	<div class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
		<span class="flex items-center gap-1.5"
			><span class="h-2.5 w-2.5 rounded-sm bg-lime-500/60"></span>misspelling in prose, reported</span
		>
		<span class="flex items-center gap-1.5"
			><span class="h-2.5 w-2.5 rounded-sm border border-dashed border-muted-foreground/50"
			></span>word in code, left alone</span
		>
	</div>
</Figure>

<style>
	/* The token's color for the theme in force; the palette is shiki's. */
	.excerpt .tok {
		color: var(--l);
	}
	:global(html.dark) .excerpt .tok {
		color: var(--d);
	}
</style>
