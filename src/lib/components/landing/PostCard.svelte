<script lang="ts">
	import { avatar, type Post } from '$lib/data/x-posts';

	/*
		One post, laid out the way X lays it out: the profile picture, name and
		handle at the top with X's mark across from them, the words as posted,
		then the date. The whole card links to the original. The role, which X
		doesn't show, sits after the handle.
	*/
	let { post }: { post: Post } = $props();

	// The post's date as X shows it, e.g. "Aug 11, 2026".
	const when = (date: string) =>
		new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			year: 'numeric',
			timeZone: 'UTC'
		});

	// X's mark, from Simple Icons.
	const xMark =
		'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z';

	// *word* is how people on X write emphasis; show it as emphasis.
	const parts = (text: string) => text.split(/(\*[^*]+\*)/).filter(Boolean);
</script>

<a
	href={post.url}
	target="_blank"
	rel="noreferrer"
	class="group flex h-full flex-col rounded-2xl border border-border bg-card p-4 transition-colors duration-200 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
>
	<span class="flex items-start gap-3">
		<img
			src={avatar(post)}
			alt=""
			width="40"
			height="40"
			loading="lazy"
			class="h-10 w-10 shrink-0 rounded-full bg-muted object-cover"
		/>
		<span class="min-w-0 grow leading-5">
			<span class="block truncate text-[15px] font-bold text-foreground">{post.name}</span>
			<span class="block truncate text-[15px] text-muted-foreground"
				>@{post.handle}{#if post.role}<span class="text-sm"> · {post.role}</span>{/if}</span
			>
		</span>
		<svg
			viewBox="0 0 24 24"
			class="mt-0.5 h-5 w-5 shrink-0 fill-foreground"
			role="img"
			aria-label="Post on X"><path d={xMark} /></svg
		>
	</span>
	<blockquote
		class="mt-3 grow whitespace-pre-line text-pretty text-[15px] leading-6 text-foreground"
	>
		{#each parts(post.text) as p, i (i)}{#if p.startsWith('*') && p.endsWith('*')}<em
					>{p.slice(1, -1)}</em
				>{:else}{p}{/if}{/each}
	</blockquote>
	<span class="mt-3 flex items-center justify-between gap-3 text-[15px] text-muted-foreground">
		<time datetime={post.date}>{when(post.date)}</time>
		<span class="text-sm transition-colors group-hover:text-foreground">View on X ↗</span>
	</span>
</a>
