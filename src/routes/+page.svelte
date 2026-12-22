<script lang="ts">
	import type { PageData } from './$types';
	import BrandIcon from '$lib/components/landing/BrandIcon.svelte';
	import Install from '$lib/components/landing/home/Install.svelte';
	import MarkedFile from '$lib/components/landing/home/MarkedFile.svelte';
	import CodeBlock from '$lib/components/CodeBlock.svelte';
	import { fields } from '$lib/data/fields';
	import { integrationGroups } from '$lib/data/integrations';
	import { quotes } from '$lib/data/quotes';
	import { sponsors } from '$lib/data/sponsors';
	import { MetaTags } from 'svelte-meta-tags';

	let { data }: { data: PageData } = $props();

	const description =
		'Vale is a command-line tool that brings code-like linting to prose. Vale is cross-platform (Windows, macOS, and Linux), written in Go, and available on GitHub.';
	const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
	const quote = quotes.find((q) => q.org === 'Datadog')!;
	const apps = integrationGroups.flatMap((g) => g.items);
	// How two of the integrations read in a sentence.
	const inline: Record<string, string> = {
		Browser: 'your browser',
		'Language server': 'a language server'
	};
	const cardAlt =
		"Vale: Your style. Our editor. A linter for prose, beside an alert reading: Use 'Vale CLI' instead of 'Vale cli'.";

	// The project and its founder, with the same @id jdkato.io uses for him.
	const jsonLd = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'Organization',
		'@id': 'https://vale.sh/#organization',
		name: 'Vale',
		url: 'https://vale.sh',
		logo: 'https://vale.sh/brand/vale-social.png',
		founder: {
			'@type': 'Person',
			'@id': 'https://jdkato.io/#person',
			name: 'Joseph Kato',
			url: 'https://jdkato.io'
		},
		sameAs: ['https://github.com/vale-cli', 'https://github.com/vale-cli/vale']
	});

	const band = 'border-b border-border/60 py-14 sm:py-16';
	const wrap = 'mx-auto max-w-5xl px-6 lg:px-8';
	const h2 = 'text-2xl font-semibold tracking-tight sm:text-3xl';
	const copy = 'mt-4 max-w-2xl text-pretty leading-7 text-muted-foreground';
	const link =
		'font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground';
	const outline =
		'inline-flex h-11 items-center justify-center rounded-lg border border-border bg-background px-6 text-sm font-medium text-foreground transition-colors hover:bg-muted/60';
	const listed = (i: number, n: number) => (i === 0 ? '' : i === n - 1 ? ', and ' : ', ');
</script>

<svelte:head>
	{@html `<script type="application/ld+json">${jsonLd}</` + `script>`}
</svelte:head>

<MetaTags
	title="Vale: Your style, our editor"
	{description}
	canonical="https://vale.sh"
	openGraph={{
		url: 'https://vale.sh',
		title: 'Vale: Your style, our editor',
		description,
		images: [
			{
				url: 'https://vale.sh/media/home-og.png',
				width: 1200,
				height: 630,
				alt: cardAlt
			}
		]
	}}
	twitter={{
		cardType: 'summary_large_image',
		site: '@jdkato',
		title: 'Vale: Your style, our editor',
		description,
		image: 'https://vale.sh/media/home-og.png',
		imageAlt: cardAlt
	}}
/>

<!--
	Set the way /brand is: one column, Inter, hairlines between the sections,
	and Grass on the button alone.

	The page makes its case and stops. What a visitor might want after that has
	a page of its own: /adopters, /guides, /agents, and /sponsor.
-->
<main>
	<header class="border-b border-border/60 py-14 sm:py-20">
		<div class={wrap}>
			<h1 class="text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl">
				Your style, our editor.
			</h1>
			<p class="mt-6 max-w-2xl text-pretty text-lg leading-8 text-muted-foreground">
				Vale is an open-source, command-line tool that brings your editorial style guide to life. It
				checks your writing against your own rules in your editor, in CI, and in your coding agent.
			</p>
			<div class="mt-8 flex flex-wrap items-center gap-3">
				<a
					href="https://docs.vale.sh/topics/quickstart"
					class="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
					>Get started</a
				>
				<Install />
			</div>
			<div class="mt-12"><MarkedFile rules={data.rules} /></div>
		</div>
	</header>

	<section id="agents" class="{band} scroll-mt-14">
		<div class={wrap}>
			<h2 class={h2}>Enforce your style on what an agent writes</h2>
			<p class={copy}>
				Vale checks each file your agent writes against your own style guide (entirely offline), and
				returns any alerts for it to fix. <a class={link} href="/agents#hook">Hooks</a> check its
				edits and commits automatically, the
				<a class={link} href="/agents#mcp">MCP server</a> lets it lint a draft or test a new rule,
				and the <a class={link} href="/agents#skills">skills</a> set up Vale from a prompt.
			</p>
			<!-- The hook's own wording, from the run pictured on /agents. -->
			<!-- vale off -->
			<pre
				class="mt-8 whitespace-pre-wrap rounded-2xl border border-border/60 bg-card p-6 font-mono text-[13px] leading-6 text-muted-foreground"><span
					class="text-foreground">agent › Edit docs/install.md</span
				>
Vale reports 1 alert(s) at error level or above in this file:
  <span class="text-red-600 dark:text-red-400"
					>line 4: House.Terms [error] — Use 'allowlist' instead of 'whitelist'.</span
				>
<span class="text-foreground">agent › Edit docs/install.md</span>
  ↳ no output (nothing left to fix)</pre>
			<!-- vale on -->
		</div>
	</section>

	<section id="configs" class="{band} scroll-mt-14">
		<div class={wrap}>
			<h2 class={h2}>Used around the world</h2>
			<!-- Each name links to where a reader can check: a config, or a post. -->
			<p class={copy}>
				{#each data.band.marks as mark (mark.name)}<a
						class={link}
						href={mark.url}
						title={mark.context}
						target="_blank"
						rel="noreferrer">{mark.name}</a
					>,{' '}{/each}and
				<a class={link} href="/adopters">{data.band.total - data.band.marks.length} more teams</a>
				use Vale. It has
				<a class={link} href="https://github.com/vale-cli/vale"
					>{compact.format(data.stats.stars)} stars</a
				>
				on GitHub and
				<a class={link} href="https://github.com/vale-cli/vale/releases"
					>{compact.format(data.stats.lifetime.value)} downloads</a
				>.
			</p>
			<figure class="mt-8 max-w-2xl border-l border-border pl-6">
				<blockquote class="text-pretty leading-7">“{quote.text}”</blockquote>
				<figcaption class="mt-2 text-sm text-muted-foreground">
					<a class={link} href={quote.url} target="_blank" rel="noreferrer"
						>{quote.by}, {quote.org}</a
					>
				</figcaption>
			</figure>
		</div>
	</section>

	<section id="how-it-works" class="{band} scroll-mt-14">
		<div class={wrap}>
			<h2 class={h2}>Start with an existing style guide</h2>
			<p class={copy}>
				Save this configuration as <code class="font-mono text-sm text-foreground">.vale.ini</code>
				in the root of your project so that everyone uses the same rules. Then run
				<code class="font-mono text-sm text-foreground">vale sync</code> to download the style, and
				<code class="font-mono text-sm text-foreground">vale docs/</code> to lint your docs. The
				<a class={link} href="/guides">style guide explorer</a> shows what {data.explorer.guides} published
				guides say about a word or phrase.
			</p>
			<div class="mt-8 rounded-2xl border border-border/60 bg-card p-6">
				<CodeBlock html={data.snippets.config} bare />
			</div>
			<p class={copy}>
				Vale works with {#each apps as app, i (app.name)}{listed(i, apps.length)}<a
						class={link}
						href={app.href}
						title={app.detail}>{inline[app.name] ?? app.name}</a
					>{/each}.
			</p>
			<p class={copy}>
				There's a guide for each kind of writing ({#each fields as f, i (f.id)}{listed(
						i,
						fields.length
					)}<a class={link} href="/for/{f.id}">{f.label}</a>{/each}).
			</p>
		</div>
	</section>

	<section id="spotlight" class="scroll-mt-14 py-14 sm:py-16">
		<div class={wrap}>
			<h2 class={h2}>Sponsors</h2>
			<p class={copy}>Vale is supported by companies that also use it in their own products.</p>
			<ul class="mt-8 grid gap-4 sm:grid-cols-2">
				{#each sponsors as s (s.name)}
					<li>
						<a
							href={s.href}
							class="flex h-full items-start gap-4 rounded-2xl border border-border/60 bg-card p-6 transition-colors hover:border-lime-500/50"
						>
							<BrandIcon name={s.name} slug={s.icon} avatar={s.avatar} size="h-6 w-6" />
							<span class="text-sm leading-6">
								<span class="block font-medium text-foreground">{s.name}</span>
								<span class="text-muted-foreground">{s.blurb}</span>
							</span>
						</a>
					</li>
				{/each}
			</ul>
			<p class={copy}>
				Vale received a $10,000 grant from
				<a class={link} href="https://floss.fund/blog/second-tranche-2025-anniversary/"
					>FLOSS/fund</a
				>
				in 2025, and is also supported by
				<a class={link} href="https://claude.com/contact-sales/claude-for-oss"
					>Claude for Open Source</a
				>.
			</p>
			<a class="{outline} mt-8" href="/sponsor">Sponsor Vale</a>
		</div>
	</section>
</main>
