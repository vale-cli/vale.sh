<script lang="ts">
	import BrandIcon from './BrandIcon.svelte';
	import Section from './Section.svelte';
	import { integrationGroups } from '$lib/data/integrations';

	// The page is prerendered with each item's main link. On Firefox, an item
	// with a Firefox listing links there once the page is hydrated.
	let onFirefox = $state(false);
	$effect(() => {
		onFirefox = /Firefox\//.test(navigator.userAgent);
	});
</script>

<Section
	editorial
	layout="stack"
	id="integrations"
	title="Integrations"
	lede="Vale integrates with many popular apps, browsers, and platforms (including VS Code, Chrome, Firefox, and GitHub Actions)."
>
	<!--
		A row per group and a link per integration. Each was a card with a
		line of detail; the detail now rides in the tooltip, and the whole list
		fits in one screen.
	-->
	<div>
		<dl class="divide-y divide-border border-y border-border">
			{#each integrationGroups as group}
				<div class="grid gap-x-8 gap-y-3 py-5 md:grid-cols-[14rem_minmax(0,1fr)]">
					<dt>
						<span class="block text-sm font-semibold tracking-tight">{group.title}</span>
						<span class="mt-1 block text-sm leading-6 text-muted-foreground">{group.note}</span>
					</dt>
					<dd>
						<ul class="flex flex-wrap gap-x-6 gap-y-3">
							{#each group.items as item}
								<li>
									<a
										href={onFirefox && item.firefox ? item.firefox : item.href}
										target={item.href.startsWith('/') ? undefined : '_blank'}
										rel={item.href.startsWith('/') ? undefined : 'noreferrer'}
										title="{item.name} — {item.detail}"
										class="group inline-flex items-center gap-2 rounded-sm text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
									>
										<BrandIcon
											name={item.name}
											slug={item.slug}
											avatar={item.avatar}
											size="h-4 w-4"
											class="text-foreground/70"
										/>
										{item.name}
									</a>
								</li>
							{/each}
						</ul>
					</dd>
				</div>
			{/each}
		</dl>
	</div>

	<div class="mt-8">
		<a
			href="https://docs.vale.sh/guides/lsp"
			class="group inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline decoration-lime-500/40 underline-offset-4 transition-colors hover:text-lime-600 dark:hover:text-lime-400"
		>
			Learn more about our integrations
		</a>
	</div>
</Section>
