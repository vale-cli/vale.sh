<script lang="ts">
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import { quotes } from '$lib/data/quotes';
	import Section from './Section.svelte';
	import BrandIcon from './BrandIcon.svelte';

	/*
		The first quote is set large on a green field and the rest sit under it
		as cards, each with the company's mark. Each
		is a link to the post it was taken from: the quote is the claim and
		the post is the receipt, the way a mark's tooltip is in the configs.
	*/
	const [lead, ...rest] = quotes;
</script>

<Section editorial layout="center" id="quotes" title="What teams write after adopting it.">
	<figure class="rounded-2xl bg-primary px-6 py-8 text-primary-foreground sm:px-10 sm:py-12">
		<BrandIcon
			name={lead.org}
			slug={lead.mark.slug}
			avatar={lead.mark.avatar}
			mono
			size="h-7 w-7"
		/>
		<blockquote
			class="mt-6 max-w-4xl text-pretty text-2xl font-medium leading-snug tracking-tight sm:text-3xl"
		>
			“{lead.text}”
		</blockquote>
		<figcaption class="mt-6 text-sm opacity-80">
			<span class="font-semibold opacity-100">{lead.org}</span> · {lead.by} ·
			<a
				href={lead.url}
				target="_blank"
				rel="noreferrer"
				class="font-semibold underline underline-offset-4">Read the post</a
			>
		</figcaption>
	</figure>

	<ul class="mt-10 grid gap-4 md:grid-cols-3">
		{#each rest as quote (quote.url)}
			<li>
				<a
					href={quote.url}
					target="_blank"
					rel="noreferrer"
					class="group flex h-full flex-col rounded-xl border border-border bg-card p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-lime-500/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
				>
					<BrandIcon
						name={quote.org}
						slug={quote.mark.slug}
						avatar={quote.mark.avatar}
						size="h-6 w-6"
					/>
					<span class="mt-4 grow text-pretty text-base leading-7 text-foreground"
						>“{quote.text}”</span
					>
					<span class="mt-6 flex items-center justify-between gap-3 text-sm">
						<span>
							<span class="block font-medium text-foreground">{quote.by}</span>
							<span class="block text-muted-foreground">{quote.org} · Blog post</span>
						</span>
						<ArrowRight
							class="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
						/>
					</span>
				</a>
			</li>
		{/each}
	</ul>

	<div class="mt-8">
		<a
			href="/library"
			class="group inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
		>
			More in the media library
			<ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
		</a>
	</div>
</Section>
