<script lang="ts">
	import ArrowRight from 'lucide-svelte/icons/arrow-right';
	import { posts } from '$lib/data/x-posts';
	import PostCard from './PostCard.svelte';
	import Section from './Section.svelte';

	/*
		After the teams' own posts in Quotes, three posts from people who run
		Vale, in one row: each says what it caught, saved, or plugged into.
		The rest, praise included, are on /posts, so the landing page never
		becomes a wall.
	*/
	const lead = posts.slice(0, 3);
</script>

<Section
	editorial
	layout="stack"
	id="posts"
	title="What it did for them."
	lede="Writers and engineers on X, word for word: where they run it and what it caught."
>
	<ul class="grid gap-4 md:grid-cols-3">
		{#each lead as post (post.url)}
			<li><PostCard {post} /></li>
		{/each}
	</ul>

	<div class="mt-8">
		<a
			href="/posts"
			class="group inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
		>
			All {posts.length} posts
			<ArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
		</a>
	</div>
</Section>
