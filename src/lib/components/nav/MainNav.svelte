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
	<!-- The links sit closer together at md, where the header has no room to
	     spare beside the search and the icon row. -->
	<nav class="flex items-center gap-3 text-sm lg:gap-5">
		{#each docsConfig.mainNav as item (item.href)}
			<a
				href={item.href}
				class={cn(
					'transition-colors hover:text-foreground/80',
					current(item.href, page.url.pathname) ? 'text-foreground' : 'text-foreground/60'
				)}
			>
				{item.title}
			</a>
		{/each}
	</nav>
</div>
