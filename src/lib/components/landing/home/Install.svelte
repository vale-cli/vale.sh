<script lang="ts">
	/*
		The install command. It starts on the visitor's OS, and a picker
		switches it to any other way the installation docs give. A phone,
		ChromeOS, or a browser that won't say starts on Homebrew.
	*/
	import InstallCommand from '$lib/components/term/InstallCommand.svelte';
	import Prompt from '$lib/components/term/Prompt.svelte';
	import { installs, platform } from '$lib/platform.svelte';

	const managers = [
		{ id: 'brew', name: 'Homebrew', command: installs.mac.command },
		{ id: 'choco', name: 'Chocolatey', command: installs.windows.command },
		{ id: 'snap', name: 'Snap', command: installs.linux.command },
		{ id: 'npm', name: 'npm', command: 'npm install --save-dev @vale-cli/vale' },
		{ id: 'pip', name: 'pip', command: 'pip install vale' },
		{ id: 'go', name: 'Go', command: 'go install github.com/vale-cli/vale/v3/cmd/vale@latest' },
		{ id: 'docker', name: 'Docker', command: 'docker pull jdkato/vale' }
	];
	const native: Record<string, string> = { mac: 'brew', windows: 'choco', linux: 'snap' };
	let picked = $state<string>();
	const chosen = $derived(picked ?? native[platform.os ?? 'mac']);
	const current = $derived(managers.find((m) => m.id === chosen)!);
	let copied = $state(false);
	async function copy() {
		try {
			await navigator.clipboard.writeText(current.command);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			// No clipboard permission: the command is still on the page to select.
		}
	}
</script>

<div class="install">
	<!-- Until a pick, the OS's command, chosen by CSS before hydration. -->
	<code
		><Prompt />
		{#if picked}{current.command}{:else}<InstallCommand />{/if}</code
	>
	<button type="button" onclick={copy} aria-label="Copy the install command: {current.command}"
		>{copied ? 'Copied' : 'Copy'}</button
	>
</div>
<p class="with">
	<label for="install-with">Install with</label>
	<select id="install-with" value={chosen} onchange={(e) => (picked = e.currentTarget.value)}>
		{#each managers as m (m.id)}<option value={m.id}>{m.name}</option>{/each}
	</select>
	or see <a href="https://docs.vale.sh/topics/installation">all options</a>.
</p>

<style>
	.install {
		display: flex;
		align-items: center;
		width: fit-content;
		max-width: 100%;
		height: 44px;
		border: 1px solid hsl(var(--border));
		border-radius: 8px;
		background: hsl(var(--card));
	}
	code {
		min-width: 0;
		overflow-x: auto;
		padding-left: 16px;
		white-space: nowrap;
		font:
			14px/1.5 ui-monospace,
			monospace;
	}
	button {
		height: 100%;
		padding: 0 16px;
		font-size: 13px;
		font-weight: 500;
		color: hsl(var(--muted-foreground));
	}
	button:hover {
		color: hsl(var(--foreground));
	}
	.with {
		flex-basis: 100%;
		font-size: 14px;
		color: hsl(var(--muted-foreground));
	}
	select {
		border-radius: 6px;
		background: hsl(var(--background));
		color: hsl(var(--foreground));
	}
	a {
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	button:focus-visible,
	select:focus-visible {
		outline: 2px solid hsl(var(--ring));
		outline-offset: 2px;
	}
</style>
