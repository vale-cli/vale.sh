<script lang="ts">
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import Stethoscope from 'lucide-svelte/icons/stethoscope';

	/*
		The landing page's notice for the style audit, in the event banner's
		form so the two read as one kind of thing when both are showing.
	*/
</script>

<a
	href="/tools/style-audit"
	class="group block border-b border-border/60 bg-lime-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
>
	<div
		class="mx-auto flex max-w-7xl items-center justify-center gap-x-2 gap-y-1 px-6 py-2 text-sm lg:px-8"
	>
		<Stethoscope class="h-4 w-4 shrink-0 text-lime-600 dark:text-lime-400" aria-hidden="true" />
		<span class="font-semibold text-lime-600 dark:text-lime-400">New</span>
		<span class="text-muted-foreground" aria-hidden="true">·</span>
		<span class="truncate font-medium">Audit your style</span>
		<span class="hidden truncate text-muted-foreground sm:inline">
			See what a newer Vale would do for it, in your browser
		</span>
		<ArrowRight
			class="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-lime-600 dark:group-hover:text-lime-400"
			aria-hidden="true"
		/>
	</div>
</a>
