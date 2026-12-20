<script lang="ts">
	import { MetaTags } from 'svelte-meta-tags';
	import Hero from '$lib/components/cms/Hero.svelte';
	import Surfaces from '$lib/components/cms/Surfaces.svelte';
	import Assets from '$lib/components/cms/Assets.svelte';
	import Loop from '$lib/components/cms/Loop.svelte';
	import Trust from '$lib/components/cms/Trust.svelte';
	import Pricing from '$lib/components/cms/Pricing.svelte';
	import Faq from '$lib/components/cms/Faq.svelte';
	import CTA from '$lib/components/cms/CTA.svelte';

	const description =
		'Vale CMS is the hosted editor for your whole Vale project — config, rules, vocabularies, and every asset — with the real engine linting as you type, and changes committed straight to your repo.';
</script>

<MetaTags
	title="Vale CMS — author your style guide with the linter running"
	{description}
	canonical="https://vale.sh/cms"
	openGraph={{
		url: 'https://vale.sh/cms',
		title: 'Vale CMS',
		description,
		images: [{ url: 'https://vale.sh/media/og/cms.png', width: 1200, height: 630, alt: 'Vale CMS' }]
	}}
/>

<!--
	Section order is an argument, not a layout.

	Surfaces says where the editor sits beside Vale's own MCP server, which is
	free and local. Assets and Loop are the editor's case: scope, then workflow.
	Trust, price, and FAQ are the questions a reader only reaches once they want
	the thing.
-->
<Hero />
<Surfaces />
<Assets />
<Loop />
<Trust />
<Pricing />
<Faq />
<CTA />
