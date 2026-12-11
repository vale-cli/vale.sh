<script lang="ts">
	import Package from 'lucide-svelte/icons/package';
	import FileCode from 'lucide-svelte/icons/file-code-2';
	import Wand from 'lucide-svelte/icons/wand-sparkles';
	import Stethoscope from 'lucide-svelte/icons/stethoscope';
	import packages from '$lib/data/packages.json';
	import { assets } from '$lib/data/assets';
	import { rules } from '$lib/data/rule-gallery';

	/**
	 * The explorer's catalogs: packages you sync, single-file assets you copy,
	 * and rules to adapt, then the audit of a style of your own. Each is its own route, so these are links styled as tabs, not
	 * a tab widget -- a widget's click and key handling would swallow the
	 * navigation, and the current route is what marks the selected one. The
	 * bar sits above each page's header so it stays put between them.
	 */
	let { active }: { active: 'packages' | 'assets' | 'rules' | 'audit' } = $props();

	const tabs = [
		{ id: 'packages', href: '/explorer', icon: Package, title: 'Packages', count: packages.length },
		{
			id: 'assets',
			href: '/explorer/assets',
			icon: FileCode,
			title: 'Views, filters & templates',
			count: assets.length
		},
		{ id: 'rules', href: '/explorer/rules', icon: Wand, title: 'Rules', count: rules.length },
		{ id: 'audit', href: '/explorer/audit', icon: Stethoscope, title: 'Audit', count: undefined }
	] as const;
</script>

<nav aria-label="Explorer sections" class="flex justify-center">
	<!-- The titles are wider than a phone, so they stack below `sm`. -->
	<ul
		class="flex w-full flex-col gap-1 rounded-lg bg-muted p-1 text-sm text-muted-foreground sm:inline-flex sm:w-auto sm:flex-row sm:items-center"
	>
		{#each tabs as tab (tab.id)}
			<li>
				<a
					href={tab.href}
					aria-current={active === tab.id ? 'page' : undefined}
					class="flex items-center gap-2 rounded-md px-3 py-2 font-medium transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500 sm:whitespace-nowrap sm:py-1.5 {active ===
					tab.id
						? 'bg-background text-foreground shadow'
						: ''}"
				>
					<tab.icon class="size-4" aria-hidden="true" />
					{tab.title}
					{#if tab.count !== undefined}
						<span class="ml-auto text-xs text-muted-foreground sm:ml-0">{tab.count}</span>
					{/if}
				</a>
			</li>
		{/each}
	</ul>
</nav>
