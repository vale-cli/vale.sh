<script lang="ts">
	import { Icons } from '../icons';
	import { page } from '$app/state';
	import { siteConfig } from '$lib/config/site.js';
	import { docsConfig } from '$lib/config/docs.js';
	import { cn } from '$lib/utils.js';

	// A page under an item's path counts as that item: /explorer/assets is
	// still the explorer. The home link matches only itself.
	const current = (href: string | undefined, pathname: string) =>
		!!href && (pathname === href || (href !== '/' && pathname.startsWith(`${href}/`)));
</script>

<div class="mr-2 hidden md:flex lg:mr-4">
	<a href="/" class="mr-4 flex items-center gap-2 lg:mr-6" aria-label={siteConfig.name}>
		<Icons.logo class="h-6 w-6" />
		<Icons.wordmark class="hidden h-[19px] w-auto lg:block" />
	</a>
	<!-- The icons show from xl up, and the links sit closer together at md:
	     below those widths the header has no room to spare beside the search
	     and the icon row. -->
	<nav class="flex items-center gap-3 text-sm lg:gap-5">
		{#each docsConfig.mainNav as item (item.href)}
			<a
				href={item.href}
				class={cn(
					'inline-flex items-center gap-1.5 transition-colors hover:text-foreground/80',
					current(item.href, page.url.pathname) ? 'text-foreground' : 'text-foreground/60'
				)}
			>
				{#if item.icon}
					<item.icon class="hidden h-4 w-4 shrink-0 xl:block" aria-hidden="true" />
				{/if}
				{item.title}
			</a>
		{/each}
	</nav>
</div>
