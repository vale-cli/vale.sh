<script lang="ts">
	// The shell prompt for the visitor's OS: `$`, or `>` on Windows.
	import { only, type Os } from '$lib/platform.svelte';

	let { os }: { os?: Os } = $props();
</script>

<span class="select-none" aria-hidden="true"
	><span class={only('unix', os)}>$</span><span class={only('windows', os)}>&gt;</span></span
>
