<script lang="ts">
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import ListTree from 'lucide-svelte/icons/list-tree';
	import Link2 from 'lucide-svelte/icons/link-2';
	import Sigma from 'lucide-svelte/icons/sigma';
	import Section from './Section.svelte';
	import CodeBlock from '$lib/components/CodeBlock.svelte';

	// The rule names its script, which Vale reads from config/scripts.
	let { rule, code }: { rule: string; code: string } = $props();

	// What the rule beside them reported on the sample files from
	// /features/scripts, as Vale printed it.
	const alerts = [
		{ at: 'install.md:3:12', text: "'was built' is passive. Who does it?" },
		{ at: 'install.md:4:9', text: "'is signed' is passive. Who does it?" },
		{ at: 'install.adoc:3:12', text: "'was written' is passive. Who does it?" }
	];

	// The other three rules on /features/scripts, each with what it found there.
	const more = [
		{
			icon: ListTree,
			title: 'The page’s structure',
			body: 'Sections, blocks, links, comments, and front matter, read in the page’s own format. One rule serves Markdown, AsciiDoc, and the rest.',
			found: "'Configure' has nothing under it."
		},
		{
			icon: Link2,
			title: 'Links and their definitions',
			body: 'Every link, anchor, and reference label, with what it points at and whether anything uses it.',
			found: "Nothing defines 'faq'."
		},
		{
			icon: Sigma,
			title: 'Counts and statistics',
			body: 'Sentences, words, and a list’s mean and spread, split the way Vale’s other checks split them.',
			found: 'Every sentence here is about 5 words long.'
		}
	];
</script>

<Section
	editorial
	id="scripts"
	eyebrow="Script rules"
	title="When a pattern can’t say it, write a program."
	lede="Most rules are a pattern. A script rule is code: it runs on every block, with the page as Vale already parsed it, and reports what it finds."
>
	<div class="grid items-start gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
		<!--
			A pattern for the passive looks for "was" and a word ending in -ed,
			and misses all three of these. The rule asks the tagger instead.
		-->
		<figure class="min-w-0 overflow-hidden rounded-xl border border-border bg-card">
			<figcaption
				class="flex items-center justify-between gap-3 border-b border-border bg-muted px-4 py-2 font-mono text-[11px] text-muted-foreground"
			>
				<span>styles/House/Passive.yml</span>
				<span>the rule</span>
			</figcaption>
			<CodeBlock html={rule} bare class="p-4 sm:p-5" />
			<div
				class="flex items-center justify-between gap-3 border-y border-border bg-muted px-4 py-2 font-mono text-[11px] text-muted-foreground"
			>
				<span>styles/config/scripts/Passive.tengo</span>
				<span>its script</span>
			</div>
			<CodeBlock html={code} bare class="p-4 sm:p-5" />
			<div
				class="overflow-x-auto border-t border-border px-4 py-3 font-mono text-[12px] leading-relaxed sm:px-5"
			>
				{#each alerts as a (a.at)}
					<div class="whitespace-nowrap">
						<span class="text-muted-foreground">{a.at}</span>
						<span class="text-amber-600 dark:text-amber-400">warning</span>
						{a.text}
					</div>
				{/each}
			</div>
		</figure>

		<div class="min-w-0">
			<p class="text-sm leading-relaxed text-foreground/85">
				A pattern for the passive misses “was built” and “was written”: neither ends in -ed. This
				rule asks Vale’s tagger for a form of <em>be</em> followed by a past participle. A script can
				read more than words:
			</p>
			<ul class="mt-4 divide-y divide-border border-y border-border">
				{#each more as item (item.title)}
					<li class="flex items-start gap-4 py-5">
						<span
							class="mt-0.5 inline-flex shrink-0 rounded-lg bg-lime-500/10 p-2 text-lime-600 dark:text-lime-400"
						>
							<item.icon class="size-4" aria-hidden="true" />
						</span>
						<span class="min-w-0 flex-1">
							<span class="block font-medium text-foreground">{item.title}</span>
							<span class="mt-1 block text-sm leading-relaxed text-foreground/85">{item.body}</span>
							<span class="mt-2 block font-mono text-xs text-muted-foreground">{item.found}</span>
						</span>
					</li>
				{/each}
			</ul>
			<div class="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium">
				<a
					href="/features/scripts"
					class="inline-flex items-center gap-1.5 underline decoration-lime-500 decoration-2 underline-offset-4 hover:text-lime-600 dark:hover:text-lime-400"
					>See all four rules run <ArrowRight class="size-4" aria-hidden="true" /></a
				>
				<a
					href="https://docs.vale.sh/checks/script"
					class="text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
					>Script reference</a
				>
			</div>
		</div>
	</div>
</Section>
