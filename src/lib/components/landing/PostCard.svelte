<script lang="ts">
	import type { Post } from '$lib/data/x-posts';

	/*
		One post from X, as a link to the original. The setup line under the
		name says where or how they run Vale, so a reader sees the substance
		before the words; the words are as posted, and the footer names the
		source and the date.
	*/
	let { post }: { post: Post } = $props();

	const initials = (name: string) =>
		name
			.split(/\s+/)
			.map((w) => w[0])
			.join('')
			.slice(0, 2)
			.toUpperCase();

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
</script>

<a
	href={post.url}
	target="_blank"
	rel="noreferrer"
	class="group flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-colors duration-200 hover:border-lime-500/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-500"
>
	<span
		class="self-start rounded-full bg-lime-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-lime-700 dark:text-lime-400"
		>{post.setup}</span
	>
	<blockquote class="mt-4 grow text-pretty text-[15px] leading-7 text-foreground">
		{post.text}
	</blockquote>
	<span class="mt-5 flex items-center gap-3">
		<span
			aria-hidden="true"
			class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-muted font-mono text-[11px] font-semibold text-muted-foreground"
			>{initials(post.name)}</span
		>
		<span class="min-w-0 grow">
			<span class="block truncate text-sm font-semibold text-foreground">{post.name}</span>
			<span class="block truncate text-xs text-muted-foreground"
				>{post.role ?? `@${post.handle}`}</span
			>
		</span>
	</span>
	<span
		class="mt-4 flex items-center justify-between gap-3 border-t border-border/60 pt-3 text-xs text-muted-foreground"
	>
		<span class="flex items-center gap-1.5">
			<svg viewBox="0 0 24 24" class="h-3 w-3 fill-current" aria-hidden="true"
				><path d={xMark} /></svg
			>
			Post on X · {when(post.date)}
		</span>
		<span class="transition-colors group-hover:text-foreground">View post ↗</span>
	</span>
</a>
