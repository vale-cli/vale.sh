<script lang="ts">
	import Check from 'lucide-svelte/icons/check';
	import Copy from 'lucide-svelte/icons/copy';
	import { Button } from '$lib/components/ui/button';
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import type { Stats } from '$lib/types/stats';
	import { assistants } from '$lib/assistants';
	import InstallCommand from '$lib/components/term/InstallCommand.svelte';
	import Prompt from '$lib/components/term/Prompt.svelte';
	import { installs, platform } from '$lib/platform.svelte';
	import ValeSession from './ValeSession.svelte';
	import { fields } from '$lib/data/fields';

	let {
		stats,
		adopters,
		rules
	}: {
		stats: Stats;
		/** How many teams the adopter list holds. */
		adopters: number;
		/** The demo's rules, highlighted, by the name of the check. */
		rules: Record<string, string>;
	} = $props();

	const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
	// Three figures beside the headline. Each is a fact with a page behind it.
	const figures = $derived([
		{
			value: compact.format(stats.stars),
			label: 'GitHub stars',
			href: 'https://github.com/vale-cli/vale'
		},
		{
			value: compact.format(stats.lifetime.value),
			label: 'downloads',
			href: 'https://github.com/vale-cli/vale/releases'
		},
		{ value: String(adopters), label: 'teams listed', href: '/adopters' }
	]);

	// The install command starts on the visitor's OS, and a picker switches
	// it to any other way the installation docs give. A phone, ChromeOS, or
	// a browser that won't say starts on Homebrew.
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
	const os = $derived(platform.os);
	let picked = $state<string>();
	const chosen = $derived(picked ?? native[os ?? 'mac']);
	const current = $derived(managers.find((m) => m.id === chosen)!);
	let copied = $state(false);
	async function copyInstall() {
		try {
			await navigator.clipboard.writeText(current.command);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			// No clipboard permission: the command is still on the page to select.
		}
	}
</script>

<section class="hero-shell">
	<div class="landing-wrap hero-grid">
		<div class="hero-copy">
			<a class="eyebrow" href="https://github.com/vale-cli/vale"
				>OPEN SOURCE · MIT <span aria-hidden="true">↗</span></a
			>
			<h1>Your style.<br /><span>Our editor.</span></h1>
			<dl class="figures">
				{#each figures as f (f.label)}
					<div>
						<dt>{f.label}</dt>
						<dd><a href={f.href}>{f.value}</a></dd>
					</div>
				{/each}
			</dl>
			<div class="hero-description">
				<p class="intro">
					Vale brings code-like linting to prose. Turn a team’s style guide, a company’s voice, or a
					journal’s author guidelines into checks that run in your editor and alongside your code.
				</p>
				<div class="actions">
					<Button size="lg" href="#how-it-works"
						>Get started <ArrowRight data-icon="inline-end" /></Button
					>
					<Button size="lg" variant="outline" href="https://docs.vale.sh">Read the docs</Button>
				</div>
				<!-- The command for the visitor's OS; the note says which, and
				     links the rest. -->
				<button
					type="button"
					class="install"
					onclick={copyInstall}
					aria-label="Copy the install command: {current.command}"
				>
					<span class="prompt"><Prompt /></span>
					<!-- Until a pick, the OS's command, chosen by CSS before hydration. -->
					<code
						>{#if picked}{current.command}{:else}<InstallCommand />{/if}</code
					>
					{#if copied}<Check aria-hidden="true" />{:else}<Copy aria-hidden="true" />{/if}
					<span class="sr-only" aria-live="polite">{copied ? 'Copied' : ''}</span>
				</button>
				<p class="hero-note">
					<label for="install-with">Install with</label>
					<select
						id="install-with"
						value={chosen}
						onchange={(e) => (picked = e.currentTarget.value)}
					>
						{#each managers as m (m.id)}<option value={m.id}>{m.name}</option>{/each}
					</select>
					· Runs offline ·
					<a href="https://docs.vale.sh/topics/installation">All options</a>
				</p>
			</div>
		</div>

		<!--
			Vale at work, as a CLI's page shows its tool: a real run over a
			file, with the rule behind each alert. It's the
			answer to "isn't Vale just regular expressions?"
		-->
		<div class="hero-terminal">
			<ValeSession {rules} />
		</div>

		<!--
			The hero's footer: a guide per kind of writing, each with the
			packages, a starting config, and the teams who run it.
		-->
		<nav class="hero-footer" aria-label="Guides">
			<span class="hero-footer-title">Guides for</span>
			<ul>
				{#each fields as f (f.id)}
					<li>
						<a href="/for/{f.id}"><f.icon class="h-4 w-4" aria-hidden="true" />{f.label}</a>
					</li>
				{/each}
			</ul>
		</nav>
	</div>
</section>

<div class="agent-strip landing-wrap">
	<div>
		<span>Setting up with an agent?</span>{#each assistants as assistant}<a
				href={assistant.href}
				target="_blank"
				rel="noreferrer">{assistant.label} ↗</a
			>{/each}<a href="/agents">Agent tools →</a>
	</div>
	<p>
		Thanks to <a href="https://claude.com/contact-sales/claude-for-oss">Claude for Open Source</a>.
	</p>
</div>

<style>
	.landing-wrap {
		max-width: 1152px;
		margin-inline: auto;
		padding-inline: 32px;
	}
	.hero-shell {
		position: relative;
		border-bottom: 1px solid hsl(var(--border));
	}
	/*
		A still backdrop: a fine dot grid that fades out toward the edges, and a
		faint wash of the accent in the corner the headline sits under. Both
		are pseudo-elements, so there is nothing in the DOM and nothing moves.
	*/
	.hero-shell::before,
	.hero-shell::after {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.hero-shell::before {
		background-image: radial-gradient(hsl(var(--foreground) / 0.08) 1px, transparent 1.2px);
		background-size: 24px 24px;
		mask-image: radial-gradient(ellipse 70% 80% at 30% 40%, #000 20%, transparent 75%);
	}
	.hero-shell::after {
		background: radial-gradient(
			ellipse 50% 60% at 12% 18%,
			hsl(var(--primary) / 0.08),
			transparent 70%
		);
	}
	.hero-grid {
		position: relative;
		padding-block: 96px 32px;
	}
	.hero-copy {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr);
		gap: 20px 64px;
		align-items: start;
	}
	.hero-terminal {
		margin-top: 56px;
	}
	.eyebrow {
		grid-column: 1 / -1;
		justify-self: start;
		font:
			500 11px/1.6 ui-monospace,
			monospace;
		letter-spacing: 0.08em;
		color: hsl(var(--muted-foreground));
	}
	h1 {
		font-size: clamp(3.5rem, 7.5vw, 6rem);
		font-weight: 500;
		line-height: 1;
		letter-spacing: -0.065em;
	}
	h1 span {
		color: hsl(var(--muted-foreground));
	}
	/*
		Under the headline on a wide screen, where the taller right column
		would otherwise leave a gap; beside it on a narrower one, where the
		headline alone would leave the right empty. Labels are set like the
		eyebrow; the numbers are the only thing with weight.
	*/
	.figures {
		grid-column: 1;
		grid-row: 3;
		display: flex;
		flex-wrap: wrap;
		gap: 12px 36px;
		margin: 8px 0 0;
	}
	.figures div {
		display: flex;
		flex-direction: column-reverse;
		gap: 2px;
	}
	.figures dt {
		font:
			500 11px/1.6 ui-monospace,
			monospace;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: hsl(var(--muted-foreground));
	}
	.figures dd {
		margin: 0;
		font-size: 28px;
		font-weight: 600;
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
		line-height: 1.1;
	}
	.figures dd a {
		color: hsl(var(--foreground));
	}
	/*
		Pinned, not auto-placed: with the figures claiming column one, the
		description would otherwise land in the row beside them and leave the
		top right empty. It spans both rows and centers on the headline and
		figures together.
	*/
	.hero-description {
		grid-column: 2;
		grid-row: 2 / span 2;
		align-self: center;
		min-width: 0;
	}
	.intro {
		max-width: 44ch;
		font-size: 18px;
		line-height: 1.75;
		color: hsl(var(--foreground));
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		margin-top: 24px;
	}
	.install {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		margin-top: 20px;
		padding: 8px 12px;
		border: 1px solid hsl(var(--border));
		border-radius: 8px;
		background: hsl(var(--card));
		font:
			13px/1.5 ui-monospace,
			monospace;
		color: hsl(var(--foreground));
		cursor: copy;
		transition: border-color 0.2s;
	}
	.install:hover {
		border-color: hsl(var(--primary) / 0.5);
	}
	.install:focus-visible {
		outline: 2px solid hsl(var(--ring));
		outline-offset: 3px;
	}
	.install {
		max-width: 100%;
	}
	.install code {
		min-width: 0;
		overflow-x: auto;
		white-space: nowrap;
	}
	.install .prompt {
		color: hsl(var(--primary));
	}
	.install :global(svg) {
		width: 14px;
		height: 14px;
		color: hsl(var(--muted-foreground));
	}
	.hero-note {
		margin-top: 12px;
		font:
			11px/1.8 ui-monospace,
			monospace;
		color: hsl(var(--muted-foreground));
	}
	.hero-note select {
		margin-left: 4px;
		padding: 2px 4px;
		border: 1px solid hsl(var(--border));
		border-radius: 6px;
		background: hsl(var(--card));
		font: inherit;
		color: hsl(var(--foreground));
		cursor: pointer;
	}
	.hero-note select:focus-visible {
		outline: 2px solid hsl(var(--ring));
		outline-offset: 2px;
	}
	.hero-note a {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	a:hover {
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	a:focus-visible {
		outline: 2px solid hsl(var(--ring));
		outline-offset: 4px;
	}
	/* A band ruled off from the terminal: a label, then the guides. */
	.hero-footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 16px 32px;
		margin-top: 56px;
		padding-top: 24px;
		border-top: 1px solid hsl(var(--border));
	}
	.hero-footer-title {
		font:
			500 11px/1.6 ui-monospace,
			monospace;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: hsl(var(--muted-foreground));
	}
	.hero-footer ul {
		display: flex;
		flex: 1;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 12px 24px;
	}
	.hero-footer a {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-size: 14px;
		font-weight: 500;
		white-space: nowrap;
		color: hsl(var(--foreground));
	}
	.hero-footer a :global(svg) {
		color: hsl(var(--primary));
	}
	.hero-footer a:hover {
		color: hsl(var(--primary));
	}
	.agent-strip {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding-block: 20px;
		font-size: 12px;
		color: hsl(var(--muted-foreground));
	}
	.agent-strip > div {
		display: flex;
		flex-wrap: wrap;
		gap: 12px 22px;
	}
	.agent-strip a {
		color: hsl(var(--foreground));
		text-decoration: underline;
		text-underline-offset: 4px;
		text-decoration-color: hsl(var(--border));
	}
	.agent-strip > p {
		font-size: 10px;
	}
	@media (max-width: 1000px) {
		/* Two columns this narrow leave a hole under the headline, and one
		   column leaves the right half empty. So the headline takes the full
		   width, and under it the paragraph and the buttons share a row. */
		.hero-copy {
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 24px 40px;
		}
		.figures {
			grid-column: 2;
			grid-row: 2;
			flex-direction: column;
			align-self: end;
			align-items: flex-end;
			gap: 14px;
			margin: 0;
			text-align: right;
		}
		.hero-description {
			grid-column: 1 / -1;
			grid-row: 3;
			align-self: start;
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 20px 40px;
			align-items: end;
			padding-top: 0;
		}
		.actions {
			margin-top: 0;
		}
		.install {
			grid-column: 1 / -1;
			justify-self: start;
			margin-top: 0;
		}
		.hero-note {
			grid-column: 1 / -1;
			margin-top: -8px;
		}
	}
	@media (max-width: 700px) {
		.landing-wrap {
			padding-inline: 24px;
		}
		.hero-grid {
			padding-block: 40px 32px;
		}
		.hero-terminal {
			margin-top: 32px;
		}
		.hero-footer {
			margin-top: 40px;
		}
		.hero-footer ul {
			display: grid;
			flex-basis: 100%;
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		h1 {
			font-size: clamp(3.5rem, 12vw, 5rem);
		}
		.hero-copy {
			grid-template-columns: 1fr;
		}
		/* One column: the description comes before the figures, so a first
		   visit reads what Vale is before how many people use it. */
		.figures {
			grid-column: 1;
			grid-row: 4;
			flex-direction: row;
			align-items: flex-start;
			gap: 12px 28px;
			margin-top: 8px;
			text-align: left;
		}
		.hero-description {
			grid-row: 3;
			display: block;
		}
		.actions {
			margin-top: 24px;
		}
		.install {
			margin-top: 16px;
		}
		.hero-note {
			margin-top: 12px;
		}
		.intro {
			font-size: 16px;
		}
	}
	@media (max-width: 400px) {
		.actions {
			flex-direction: column;
			align-items: stretch;
		}
	}
</style>
