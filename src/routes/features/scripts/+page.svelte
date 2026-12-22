<script lang="ts">
	import { MetaTags } from 'svelte-meta-tags';
	import FeatureShell from '$lib/components/features/FeatureShell.svelte';
	import Section from '$lib/components/features/Section.svelte';
	import InlineCode from '$lib/components/features/InlineCode.svelte';
	import CodeBlock from '$lib/components/CodeBlock.svelte';
	import { features } from '$lib/features';

	let { data } = $props();

	const feature = features.find((f) => f.slug === 'scripts')!;

	/*
		What a script is given besides its block, as the reference lists it.
		Each one is worked out only for a script that reads it.
	*/
	const given = [
		{
			name: 'sections',
			what: 'The page divided at its headings, with each level, title, and body.'
		},
		{ name: 'blocks', what: 'Every block in order, with its kind and its layout counts.' },
		{ name: 'links', what: 'Each link, image, and reference, with its target and text.' },
		{ name: 'definitions', what: 'Each link and footnote label, and whether anything uses it.' },
		{ name: 'anchors', what: 'Every id a link can point at, heading ids included.' },
		{ name: 'comments', what: 'Each comment, as the page’s format writes one.' },
		{ name: 'front_matter', what: 'Where the front matter is, on a page that has some.' },
		{ name: 'vocab', what: 'The project’s accepted terms, as written in its vocabularies.' }
	];

	const functions = [
		{ name: 'vale.sentences', what: 'The sentences of a text, as Vale splits them.' },
		{ name: 'vale.words', what: 'Its words, with no punctuation among them.' },
		{ name: 'vale.tagged', what: 'Its words, each with its part of speech.' },
		{ name: 'vale.cased', what: 'Whether a text is cased as a capitalization rule specifies.' },
		{
			name: 'vale.regex',
			what: 'A pattern in the syntax of every other rule, lookarounds included.'
		},
		{ name: 'vale.pairs', what: 'What opens and never closes, such as an ifdef with no endif.' },
		{ name: 'vale.stats', what: 'A list’s count, sum, mean, deviation, minimum, and maximum.' },
		{ name: 'vale.keep', what: 'A value one rule works out, for the rules after it to read.' }
	];

	const versus = [
		{
			what: 'Runs with',
			vale: 'The vale binary, with nothing else to install.',
			other: 'An interpreter, and the packages the plugin imports.'
		},
		{
			what: 'Can reach',
			vale: 'Only the page it’s linting.',
			other: 'Anything on the machine, including files, the network, and the shell.'
		},
		{
			what: 'Is handed',
			vale: 'Sections, links, sentences, and parts of speech, in every format Vale reads.',
			other: 'Text, or a syntax tree for one format (a tagger is a library to add).'
		},
		{
			what: 'Is shared as',
			vale: 'A style folder, installed with vale sync.',
			other: 'A package on npm or PyPI.'
		},
		{
			what: 'Can import',
			vale: 'text, fmt, math, vale, and modules you write.',
			other: 'Anything on npm or PyPI.'
		}
	];

	const description =
		'Most Vale rules are declarative, such as a pattern or a list of terms. When a rule needs more, it can be a program that runs on each block, with the page as Vale parsed it.';
</script>

<MetaTags
	title="Scripts — Vale"
	{description}
	canonical="https://vale.sh/features/scripts"
	openGraph={{
		url: 'https://vale.sh/features/scripts',
		title: 'Scripts',
		description,
		images: [
			{ url: 'https://vale.sh/media/og/scripts.png', width: 1200, height: 630, alt: 'Scripts' }
		]
	}}
/>

{#snippet code(title: string, html: string)}
	<div class="overflow-hidden rounded-xl border border-border bg-card">
		<div
			class="border-b border-border bg-muted px-4 py-2 font-mono text-[11px] text-muted-foreground"
		>
			{title}
		</div>
		<CodeBlock {html} bare class="p-4 sm:p-5" />
	</div>
{/snippet}

{#snippet names(list: { name: string; what: string }[])}
	<dl class="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
		{#each list as item}
			<div>
				<dt><InlineCode>{item.name}</InlineCode></dt>
				<dd class="mt-1 text-sm leading-relaxed text-foreground/85">{item.what}</dd>
			</div>
		{/each}
	</dl>
{/snippet}

<FeatureShell
	{feature}
	lede="Most of Vale’s checks are declarative, such as a pattern to find or a word to swap. When a check needs more logic, you can write it as a script in Tengo, a small language that reads like Go. A script rule runs on each block in its scope. It can read the page as Vale parsed it, including the sections, links, sentences, and the part of speech of each word."
	docs={{ href: 'https://docs.vale.sh/checks/script', label: 'Script reference' }}
>
	<Section
		title="Example run"
		lede="Each alert below comes from a script rule. One checks grammar, another measures sentence length, and the other two check the page’s structure."
		wide
	>
		<div class="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
			{@render code('install.md', data.html.page)}
			{@render code('install.adoc', data.html.adoc)}
		</div>
		<div class="mt-4">{@render code('vale install.md install.adoc', data.html.run)}</div>
	</Section>

	<Section
		title="Scripts can check grammar"
		lede="A pattern for the passive looks for “was” and a word ending in -ed. It misses “was built” and “was written,” and it reports “was tired.” This script uses the part-of-speech tagger instead, and matches a form of be followed by a past participle."
	>
		{@render code('House/Passive.yml', data.html.passiveRule)}
		<p class="mt-6 text-sm leading-relaxed text-foreground/85">
			<InlineCode>setup</InlineCode> runs once. The import and the table are built when the rule loads
			and reused for each sentence. <InlineCode>scope</InlineCode> is the sentence, and <InlineCode
				>matches</InlineCode
			>
			is what the rule reports. Each entry is a range in the scope, with an optional message of its own
			and a fix an editor can apply.
		</p>
	</Section>

	<Section
		title="Scripts get the parsed page"
		lede="A script scoped to the full page doesn’t have to split it on # or guess where a link ends. Vale parses the page in its own format and gives the script the result. One rule then works for Markdown, AsciiDoc, reStructuredText, and the other formats Vale supports."
	>
		<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
			{@render code('House/EmptySection.yml', data.html.emptyRule)}
			{@render code('House/Links.yml', data.html.linksRule)}
		</div>
		<p class="mt-6 text-sm leading-relaxed text-foreground/85">
			The same two rules reported the empty section in <InlineCode>install.adoc</InlineCode>. The
			rules don't include any format-specific heading syntax. Besides its block, a script can read:
		</p>
		<div class="mt-6">{@render names(given)}</div>
	</Section>

	<Section
		title="Scripts can measure text"
		lede="A script can compute values from the text before it reports. This one counts the words in each sentence of a paragraph and reports a paragraph whose sentences are all about the same length."
	>
		{@render code('House/Rhythm.yml', data.html.rhythmRule)}
		<p class="mt-6 text-sm leading-relaxed text-foreground/85">
			The <InlineCode>vale</InlineCode> module is the part of Vale a script can call. It splits and tags
			text the same way as Vale’s other checks. Scripts and built-in checks use the same definition of
			a word:
		</p>
		<div class="mt-6">{@render names(functions)}</div>
	</Section>

	<Section
		title="A rule we use on this site"
		lede="We want the copy on this site to sound like the documentation we wrote in 2022, which rarely has two short sentences in a row. The following script splits the text into sentences, counts the words in each one, and reports a pair when both have eight words or fewer."
		wide
	>
		{@render code('Site/ShortPairs.yml', data.html.pairsRule)}
		<p class="mt-6 text-sm leading-relaxed text-foreground/85">
			We ran it on the 2022 documentation (39 pages), and it reported a single pair. The first line
			of the page below used to be a heading on this site:
		</p>
		<div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
			<!-- vale off -->
			{@render code('overview.md', data.html.pairsPage)}
			{@render code('vale overview.md', data.html.pairsOut)}
			<!-- vale on -->
		</div>
	</Section>

	<Section
		title="Setup runs once"
		lede="A script runs on every block of its scope, and so does everything in it. setup declares what stays the same from block to block, such as imports, tables, functions, and patterns compiled with vale.regex. It runs once when the rule loads, and what it declares is there for the script each time."
	>
		<p class="text-sm leading-relaxed text-foreground/85">
			The passive rule above builds its table of <em>be</em> in <InlineCode>setup</InlineCode>, and
			the script that runs on each sentence only reads it. Vale runs a rule on several blocks at
			once, each with its own copy, so what <InlineCode>setup</InlineCode> declares is read, not changed.
		</p>
	</Section>

	<Section
		title="Modules, like any code"
		lede="A function several rules use goes in a .tengo file inside the style, and each rule imports it by its place under the styles directory. A module that more than one style needs goes in config/scripts, where any rule can import it."
	>
		<div class="grid grid-cols-1 gap-4">
			{@render code('styles/House/lib/names.tengo', data.html.moduleCode)}
			{@render code('styles/House/Title.yml', data.html.moduleRule)}
		</div>
		<p class="mt-6 text-sm leading-relaxed text-foreground/85">
			A module imported at the top of a rule is set up once and kept from block to block. One that
			exports only data is read once for the whole style and shared by its rules. Rules that read
			the same block can share work too. The first rule to split it stores the result, and the rest
			read it back.
		</p>
		<div class="mt-6">{@render code('Shared between rules', data.html.keepCode)}</div>
		<p class="mt-6 text-sm leading-relaxed text-foreground/85">
			When what a rule keeps is a map, <InlineCode>vale.needs</InlineCode> tells Vale which keys the
			rule cares about, and Vale stops running the rule on the blocks that have none of them.
		</p>
	</Section>

	<Section
		title="Fast enough to leave on"
		lede="A script is compiled once, when the rule loads, and Vale runs it on a file’s blocks in parallel. This page’s four rules lint all 83 pages of Vale’s own documentation in about 0.4 seconds on a four-core machine."
	>
		{@render code('vale audit', data.html.auditOut)}
		<p class="mt-6 text-sm leading-relaxed text-foreground/85">
			<InlineCode>vale audit --sample</InlineCode> times each rule over a document (here those 83 pages
			run together), and a slow rule is found before it’s released. Tagging every sentence for its part
			of speech is the costly step, and the rules that read the page’s structure take under a millisecond.
			The audit also lists the code a style no longer needs, such as a loop that splits lines Vale already
			split.
		</p>
		<p class="mt-4 text-sm leading-relaxed text-foreground/85">
			Each block has a time limit, two seconds unless the rule sets <InlineCode>timeout</InlineCode
			>. A rule that runs out of time is skipped for that file with a warning that names it, and
			every other rule still reports.
		</p>
	</Section>

	<Section
		title="Scripts run in a sandbox"
		lede="A script doesn’t have access to your files, the network, or other programs, even if it comes from a package you didn’t write (or an agent wrote it for you). It’s given the page Vale is linting, and it can only report alerts and suggest fixes."
		wide
	>
		<p class="text-sm leading-relaxed text-foreground/85">
			For example, the following rule tries to read a file with Tengo’s <InlineCode>os</InlineCode> module.
			Vale doesn’t make that module available, and it reports an error before linting anything:
		</p>
		<div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
			{@render code('Files/ReadFile.yml', data.html.fileRule)}
			{@render code('vale install.md', data.html.fileOut)}
		</div>
		<p class="mt-8 text-sm leading-relaxed text-foreground/85">
			Scripts also have a time limit (two seconds for each block, by default). If a script never
			finishes, Vale skips it for that file and still runs your other rules:
		</p>
		<div class="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
			{@render code('Loop/Forever.yml', data.html.loopRule)}
			{@render code('vale install.md', data.html.loopOut)}
		</div>
	</Section>

	<Section
		title="Why not Python or JavaScript?"
		lede="Tengo is a full language, with functions, closures, maps, loops, and modules, and anything a linter plugin computes, a script can. What sets the two apart is what the code runs inside of."
	>
		<div class="divide-y divide-border overflow-hidden rounded-xl border border-border text-sm">
			<div
				class="hidden bg-muted px-4 py-2.5 text-xs font-medium text-muted-foreground sm:grid sm:grid-cols-[8rem_1fr_1fr] sm:gap-6"
			>
				<span></span>
				<span>A Vale script</span>
				<span>A Python or JavaScript plugin</span>
			</div>
			{#each versus as row}
				<div class="grid gap-2 px-4 py-3 sm:grid-cols-[8rem_1fr_1fr] sm:gap-6">
					<div class="font-medium text-foreground">{row.what}</div>
					<div class="leading-relaxed text-foreground/85">
						<span class="block text-xs text-muted-foreground sm:hidden">Vale</span>
						{row.vale}
					</div>
					<div class="leading-relaxed text-muted-foreground">
						<span class="block text-xs sm:hidden">Python or JavaScript</span>
						{row.other}
					</div>
				</div>
			{/each}
		</div>
		<p class="mt-6 text-sm leading-relaxed text-foreground/85">
			A downloaded style can’t read your files or call out, so running someone else’s rules is as
			safe as running your own. Scripts can’t use the Python or JavaScript package ecosystems. A
			rule that needs a machine-learning model or a package from PyPI belongs in its own tool, and
			<InlineCode>vale --output=JSON</InlineCode> lets the two report together.
		</p>
	</Section>

	<Section
		title="A rule like any other"
		lede="A script rule has a message, a level, and a scope, and a project turns it on, off, or down the same way it does any rule. Its parameters are set from .vale.ini, its alerts can include fixes, and its tests run with vale test."
	>
		<p class="text-sm leading-relaxed text-foreground/85">
			Cases listed under a rule’s <InlineCode>tests</InlineCode> lint their input with the real script
			and compare the alerts, so a script can change without a rule quietly going wrong.
		</p>
	</Section>
</FeatureShell>
