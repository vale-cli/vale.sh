<script lang="ts">
	import { MetaTags } from 'svelte-meta-tags';
	import FeatureShell from '$lib/components/features/FeatureShell.svelte';
	import Section from '$lib/components/features/Section.svelte';
	import BarChart from '$lib/components/features/BarChart.svelte';
	import ProjectPicker from '$lib/components/features/ProjectPicker.svelte';
	import ExternalLink from '$lib/components/features/ExternalLink.svelte';
	import InstallCommand from '$lib/components/term/InstallCommand.svelte';
	import Prompt from '$lib/components/term/Prompt.svelte';
	import { features } from '$lib/features';
	import { projects } from '$lib/data/speed';

	const feature = features.find((f) => f.slug === 'speed')!;

	const fmt = new Intl.NumberFormat('en-US');

	let active = $state('gitlab');
	const current = $derived(projects.find((p) => p.id === active)!);

	/*
		The severity split from that same run. It is on a speed page because it is
		the context the raw total needs: 25,020 alerts is not 25,020 defects, and
		the shape of the split is what lets a team run every rule without the
		pipeline becoming noise.
	*/
	const levels = $derived([
		{
			label: 'suggestion',
			value: current.levels.suggestion,
			display: fmt.format(current.levels.suggestion),
			note: 'Advisory. Shown in your editor while you write, and never fails a build.'
		},
		{
			label: 'warning',
			value: current.levels.warning,
			display: fmt.format(current.levels.warning),
			note: 'Review these before merging.'
		},
		{
			label: 'error',
			value: current.levels.error,
			display: fmt.format(current.levels.error),
			note: 'What the project has decided should stop a build.'
		}
	]);

	const totalAlerts = $derived(
		current.levels.suggestion + current.levels.warning + current.levels.error
	);

	/*
		Built as one string rather than as markup: inside `whitespace-pre` a line
		break in the template is a line break on the page, so splitting the
		command across source lines would split it on screen too.
	*/
	const command = $derived(
		`time vale${current.glob ? ` --glob='${current.glob}'` : ''} ${current.target}`
	);

	const page = [
		{ label: 'Vale', value: 36 },
		{ label: '+ Microsoft', value: 57 },
		{ label: '+ Google', value: 64 },
		{ label: '+ write-good, proselint', value: 130 }
	];

	const local = [
		{
			title: 'Nothing to install alongside it',
			body: 'Vale is one statically linked executable. It doesn’t start an interpreter or resolve modules before linting. It doesn’t upload your files or wait for a server to respond.'
		},
		{
			title: 'Every core you have',
			body: 'The GitLab run used more than five cores’ worth of CPU throughout. Vale lints several files at a time and reports results as each file finishes.'
		}
	];

	const where = [
		{
			when: 'While you write',
			body: 'The language server loads your styles once and caches them in memory. Re-linting the buffer then costs a fraction of a cold run. Your editor shows each alert along with any fix the rule defines.',
			href: 'https://docs.vale.sh/guides/lsp',
			cta: 'Editor integration'
		},
		{
			when: 'Before you commit',
			body: 'Vale lints a typical repository in well under a second. At that speed, a pre-commit hook doesn’t slow commits enough for people to bypass it with --no-verify.',
			href: 'https://docs.vale.sh/integrations/pre-commit',
			cta: 'pre-commit'
		},
		{
			when: 'In CI',
			body: 'A single binary to fetch and a machine-readable report to publish—no toolchain to provision on the runner first.',
			href: 'https://github.com/vale-cli/vale-action',
			cta: 'GitHub Actions'
		}
	];

	const description =
		"Vale checks about 470 documentation pages a second—GitLab's 2,826-page repository, 31.3 MB against 82 rules, in about 6 seconds.";
</script>

<MetaTags
	title="Built for speed — Vale"
	{description}
	canonical="https://vale.sh/features/speed"
	openGraph={{
		url: 'https://vale.sh/features/speed',
		title: 'Built for speed',
		description,
		images: [
			{
				url: 'https://vale.sh/media/og/speed.png',
				width: 1200,
				height: 630,
				alt: 'Built for speed'
			}
		]
	}}
/>

<FeatureShell
	{feature}
	lede="How long a linter takes determines where it fits in your day. A checker that takes an afternoon belongs in a nightly job, where you hear about a problem long after you stopped thinking about it. If it finishes while you're still reading the diff, it can run in your editor and in your pre-commit hook and pipeline. Even with identical rules, that's a different tool."
	docs={{ href: 'https://docs.vale.sh/topics/installation', label: 'Install Vale' }}
>
	<Section
		title="Benchmarks on real documentation"
		lede="These four projects use four different markup formats. Each was linted with the unmodified configuration in its repository, including its rules and overrides. Pick one to see what a full run costs it."
	>
		<div>
			<ProjectPicker {projects} bind:active />
		</div>
		<p class="mt-3 text-xs leading-relaxed text-muted-foreground/70">
			Pages per second of wall clock over the whole corpus. Files run several at a time, so this is
			throughput, not the time a single page takes.
		</p>

		<p class="mt-6 text-sm leading-relaxed text-foreground/85">
			Vale parses all three of these formats itself, and the format doesn't explain the difference
			between these runs. Per page of wall clock, they range from about 2 ms for GitLab's Markdown
			to about 7 ms for CircleCI's AsciiDoc. The cost depends more on what the rules do than on how
			many there are. Docker runs fourteen rules and GitLab runs eighty-two.
		</p>
		<p class="mt-8 text-sm leading-relaxed text-foreground/85">
			Each run checked all pages with all rules, without sampling or an incremental cache. Each
			project links to its own docs and config above, so any of these is reproducible with one
			command.
		</p>
	</Section>

	<Section
		title="Every rule, without the noise"
		lede="Vale has three alert levels, and each project sets the level of each rule. Assigning levels makes it practical to turn on all the rules. This chart uses the project selected above."
	>
		<div class="rounded-2xl border border-border bg-card p-6 sm:p-8">
			<BarChart
				rows={levels}
				unit=""
				caption="Alerts by level from the same run, using the project's own configuration."
			/>
		</div>

		<p class="mt-6 text-sm leading-relaxed text-foreground/85">
			The charts differ because the projects' policies differ. GitLab reserves <code
				class="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">error</code
			>
			for 18 findings across 2,826 pages and lets the rest inform; Docker puts nearly half of its findings
			there. Neither is wrong. A project sets the level in each rule, and decides once what stops a build.
		</p>
	</Section>

	<Section
		title="What another style guide costs you"
		lede="The useful measure is what it costs to turn on the rules you want."
	>
		<div class="rounded-2xl border border-border bg-card p-6 sm:p-8">
			<BarChart
				rows={page}
				caption="One 2 KB documentation page, linted from cold. Mean of 15 runs after warm-up."
			/>
		</div>

		<p class="mt-6 text-sm leading-relaxed text-foreground/85">
			Going from one style guide to five adds 94 ms. Most of those 94 ms are the one-time cost of
			loading and compiling the rules, paid on every CLI invocation. The language server pays it
			once and then keeps the styles in memory, which is why it can re-lint as you type.
		</p>
	</Section>

	<Section title="A single binary">
		<div
			class="overflow-x-auto rounded-2xl border border-border bg-card p-5 font-mono text-[13px] leading-relaxed sm:p-6"
		>
			<div class="whitespace-pre">
				<span class="text-lime-600 dark:text-lime-400"><Prompt /></span>{' '}<InstallCommand />
			</div>
			<div class="mt-3 whitespace-pre">
				<span class="text-lime-600 dark:text-lime-400"><Prompt /></span> vale doc/
			</div>
			<div class="mt-3 whitespace-pre text-muted-foreground/60">
				# That's the whole dependency list.
			</div>
		</div>

		<div class="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
			{#each local as item}
				<div class="rounded-xl border border-border bg-card p-5">
					<h3 class="text-sm font-medium text-foreground">{item.title}</h3>
					<p class="mt-2 text-sm leading-relaxed text-foreground/85">{item.body}</p>
				</div>
			{/each}
		</div>
	</Section>

	<Section title="Where to run Vale" wide>
		<div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
			{#each where as item}
				<div class="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6">
					<h3 class="font-medium text-foreground">{item.when}</h3>
					<p class="text-sm leading-relaxed text-foreground/85">{item.body}</p>
					<a
						href={item.href}
						class="mt-auto pt-2 text-sm font-medium text-lime-600 underline decoration-lime-500/40 underline-offset-4 dark:text-lime-400"
						>{item.cta} →</a
					>
				</div>
			{/each}
		</div>
	</Section>

	<Section
		title="Check it yourself"
		lede="Every figure here comes from a public repository and an unmodified configuration. These are the exact commands for the project selected above—and then run it on your own docs, which is the number that actually matters."
	>
		<div
			class="overflow-x-auto rounded-2xl border border-border bg-card p-5 font-mono text-[13px] leading-relaxed sm:p-6"
		>
			<div class="whitespace-pre">
				<span class="text-lime-600 dark:text-lime-400">$</span> git clone --depth 1 {current.clone}
			</div>
			<div class="whitespace-pre">
				<span class="text-lime-600 dark:text-lime-400">$</span> cd {current.dir}
			</div>
			<div class="whitespace-pre">
				<span class="text-lime-600 dark:text-lime-400">$</span>
				{command}
			</div>
			<div class="mt-3 whitespace-pre text-muted-foreground/60">
				# Then try it on your own docs, which is the number that matters.
			</div>
		</div>

		<div class="mt-6 rounded-xl border border-border bg-muted p-5">
			<h3 class="text-sm font-medium text-foreground">Methodology</h3>
			<p class="mt-2 text-sm leading-relaxed text-foreground/85">
				Vale v3.30.0, built from commit
				<code class="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">6d0f15d5</code>, on an
				Apple M1 with 8 cores, macOS 15.7. The {current.name} figures use commit
				<code class="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">{current.commit}</code>
				and the
				<ExternalLink href={current.config}>.vale.ini</ExternalLink> in that repository, unmodified.
				The per-page figures use this site's documentation with
				<code class="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]"
					>Vale, Microsoft, Google, write-good, proselint</code
				>
				at
				<code class="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]"
					>MinAlertLevel = suggestion</code
				>. Your hardware and your prose will give you different numbers; the commands above are the
				ones that tell you which.
			</p>
		</div>
	</Section>
</FeatureShell>
