<script lang="ts">
	// The install command for the visitor's OS.
	import { installs, oses, only, type Os } from '$lib/platform.svelte';

	let { os }: { os?: Os } = $props();
</script>

{#each oses as target (target)}<span class={only(target, os)}>{installs[target].command}</span
	>{/each}
