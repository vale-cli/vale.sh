<script lang="ts">
	import type { PageData } from './$types';
	import Overview from '$lib/components/landing/Overview.svelte';
	import AuditBanner from '$lib/components/landing/AuditBanner.svelte';
	import SponsorSpotlight from '$lib/components/landing/SponsorSpotlight.svelte';
	import AdopterConfigs from '$lib/components/landing/AdopterConfigs.svelte';
	import Promo from '$lib/components/landing/Promo.svelte';
	import FeatureIndex from '$lib/components/landing/FeatureIndex.svelte';
	import HowItWorks from '$lib/components/landing/HowItWorks.svelte';
	import Integrations from '$lib/components/landing/Integrations.svelte';
	import Browser from '$lib/components/landing/Browser.svelte';
	import Agents from '$lib/components/landing/Agents.svelte';
	import WritingGuides from '$lib/components/landing/WritingGuides.svelte';
	import StyleGuides from '$lib/components/landing/StyleGuides.svelte';
	import Quotes from '$lib/components/landing/Quotes.svelte';
	import { MetaTags } from 'svelte-meta-tags';

	let { data }: { data: PageData } = $props();

	const description =
		'Vale is a command-line tool that brings code-like linting to prose. Cross-platform, written in Go, and run by teams at AWS, NVIDIA, Microsoft, GitLab, and Red Hat.';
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
	The page makes its case and then stops. Everything a visitor might want
	*after* being convinced lives on its own page: the adopter explorer on
	/adopters, recognition and infrastructure on /sponsor, events and press in
	the library, and the agent toolchain's detail on /agents.

	The order is the argument. The hero says what Vale is and who runs it,
	and the video shows it. Then the ways in: a guide per kind of writing.
	Then the proof, in three parts: the configs teams publish, the style
	guides those configs come from, and what the teams wrote about it. The
	sponsor band follows the proof, since that visibility is what a
	sponsorship buys. The product sections come after, and Getting started
	closes the page because the hero's button lands there. The blog is in
	the header.
-->
<main>
	{#if data.engine}<AuditBanner />{/if}
	<Overview stats={data.stats} adopters={data.band.total} marks={data.band.marks} />
	<Promo />
	<WritingGuides />
	<AdopterConfigs band={data.band} editorial />
	<StyleGuides explorer={data.explorer} />
	<Quotes />
	<SponsorSpotlight editorial />
	<FeatureIndex />
	<Integrations />
	<Browser />
	<Agents />
	<HowItWorks snippets={data.snippets} />
</main>
