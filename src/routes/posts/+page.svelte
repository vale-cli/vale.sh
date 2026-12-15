<script lang="ts">
	import { MetaTags } from 'svelte-meta-tags';
	import PostCard from '$lib/components/landing/PostCard.svelte';
	import { siteConfig } from '$lib/config/site';
	import { posts } from '$lib/data/x-posts';

	/*
		Every post in x-posts.ts, in the same cards as the landing page's row.
		The teams' longer write-ups are in the library.
	*/
	const description =
		'Posts on X from writers and engineers who run Vale: where they run it and what it caught, word for word, each linked to the original.';
</script>

<MetaTags
	title="What it did for them — Vale"
	{description}
	canonical="https://vale.sh/posts"
	openGraph={{
		url: 'https://vale.sh/posts',
		title: 'What it did for them',
		description,
		images: [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: 'The Vale logo' }]
	}}
/>

<article>
	<header class="border-b border-border/60 py-14 sm:py-20">
		<div class="mx-auto max-w-5xl px-6 lg:px-8">
			<h1 class="text-base/7 font-semibold text-lime-600 dark:text-lime-400">Posts</h1>
			<p class="mt-2 max-w-2xl text-pretty text-4xl font-semibold tracking-tight sm:text-5xl">
				What it did for them.
			</p>
			<p class="mt-6 max-w-2xl text-pretty text-lg leading-8 text-muted-foreground">
				Writers and engineers on X, word for word: where they run Vale and what it caught. Teams'
				longer write-ups are in the
				<a
					href="/library"
					class="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
					>library</a
				>.
			</p>
		</div>
	</header>

	<section class="py-14 sm:py-16">
		<div class="mx-auto max-w-5xl px-6 lg:px-8">
			<ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each posts as post (post.url)}
					<li><PostCard {post} /></li>
				{/each}
			</ul>
		</div>
	</section>
</article>
