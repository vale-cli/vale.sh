/**
 * A blog's posts, from its address: the page finds the feed and reads the
 * posts out of it. The server only fetches (see routes/tools/voice-builder/
 * fetch); every parse here is the browser's own DOMParser.
 */

/** What the fetch route returns: the final address, its type, and its text. */
export type Fetched = { url: string; type: string; body: string };

export type Post = { title: string; link: string; html: string };

export type Blog = { feed: string; title: string; posts: Post[] };

export class FeedError extends Error {}

const FEED_TYPES = /(?:rss|atom)\+xml|\/xml/i;

// Where blog engines put a feed when the page doesn't link one.
const FEED_PATHS = ['feed', 'feed.xml', 'rss.xml', 'atom.xml', 'index.xml', 'rss'];

const parse = (text: string, type: 'text/html' | 'text/xml') =>
	new DOMParser().parseFromString(text, type);

/** A child element by its qualified name, such as `content:encoded`. */
const child = (el: Element, name: string) =>
	[...el.children].find((c) => c.tagName.toLowerCase() === name);

const text = (el: Element | undefined) => el?.textContent?.trim() ?? '';

/** Whether a fetched body is a feed rather than a page. */
export function isFeed(f: Fetched): boolean {
	if (FEED_TYPES.test(f.type) && !/html/i.test(f.type)) return true;
	return /^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<(?:rss|feed|rdf:RDF)\b/.test(f.body);
}

/** The feeds a page links to, as absolute addresses. */
export function feedLinks(html: string, base: string): string[] {
	const doc = parse(html, 'text/html');
	const out: string[] = [];
	for (const link of doc.querySelectorAll('link[rel~="alternate"]')) {
		const type = link.getAttribute('type') ?? '';
		const href = link.getAttribute('href');
		if (!href || !/(?:rss|atom)\+xml/i.test(type)) continue;
		try {
			out.push(new URL(href, base).href);
		} catch {
			// An href that isn't an address.
		}
	}
	return [...new Set(out)];
}

/** Where to look when a page links no feed: beside it, then at the root. */
export function guesses(address: string): string[] {
	const url = new URL(address);
	// Medium serves a writer's feed at /feed/@name.
	const medium = /^\/(@[^/]+)/.exec(url.pathname);
	if (url.hostname === 'medium.com' && medium) return [`${url.origin}/feed/${medium[1]}`];

	const dir = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
	const bases = [...new Set([`${url.origin}${dir}`, `${url.origin}/`])];
	return bases.flatMap((b) => FEED_PATHS.map((p) => new URL(p, b).href));
}

/** The posts in an RSS or Atom feed, with each one's full HTML. */
export function readFeed(xml: string, base: string): { title: string; posts: Post[] } {
	const doc = parse(xml, 'text/xml');
	const root = doc.documentElement;
	if (!root || root.tagName.toLowerCase() === 'parsererror' || doc.querySelector('parsererror')) {
		throw new FeedError('The feed couldn’t be read.');
	}

	const abs = (href: string) => {
		try {
			return new URL(href, base).href;
		} catch {
			return href;
		}
	};

	const posts: Post[] = [];
	const channel = child(root, 'channel') ?? root;

	// RSS 2.0, and RSS 1.0, where the items sit beside the channel.
	const items = [...channel.children, ...root.children].filter(
		(el) => el.tagName.toLowerCase() === 'item'
	);
	for (const item of new Set(items)) {
		posts.push({
			title: text(child(item, 'title')),
			link: abs(text(child(item, 'link'))),
			html: text(child(item, 'content:encoded')) || text(child(item, 'description'))
		});
	}

	// Atom.
	for (const entry of [...root.children].filter((el) => el.tagName.toLowerCase() === 'entry')) {
		const links = [...entry.children].filter((el) => el.tagName.toLowerCase() === 'link');
		const link =
			links.find((l) => (l.getAttribute('rel') ?? 'alternate') === 'alternate') ?? links[0];
		const body = child(entry, 'content') ?? child(entry, 'summary');
		const html =
			body?.getAttribute('type') === 'xhtml' ? (body.innerHTML ?? '').trim() : text(body);
		posts.push({
			title: text(child(entry, 'title')),
			link: abs(link?.getAttribute('href') ?? ''),
			html
		});
	}

	return { title: text(child(channel, 'title')), posts: posts.filter((p) => p.html) };
}

/**
 * A blog's posts from the address of the blog, a post, or the feed itself.
 * `get` fetches through the server; it throws on a refused or failed fetch.
 */
export async function fromBlog(
	address: string,
	get: (url: string) => Promise<Fetched>
): Promise<Blog> {
	const first = await get(address);
	const tried = new Set<string>();
	const tryFeed = async (url: string, fetched?: Fetched): Promise<Blog | null> => {
		if (tried.has(url)) return null;
		tried.add(url);
		try {
			const f = fetched ?? (await get(url));
			if (!isFeed(f)) return null;
			const { title, posts } = readFeed(f.body, f.url);
			return posts.length ? { feed: f.url, title, posts } : null;
		} catch {
			return null;
		}
	};

	if (isFeed(first)) {
		const blog = await tryFeed(first.url, first);
		if (blog) return blog;
		throw new FeedError('That feed has no posts in it.');
	}
	for (const url of [...feedLinks(first.body, first.url), ...guesses(first.url)]) {
		const blog = await tryFeed(url);
		if (blog) return blog;
	}
	throw new FeedError('No feed was found at that address. Try the address of the feed itself.');
}

/** Words in a post's text, to tell a full post from a summary. */
export const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Under this many words, a feed's posts are probably summaries. */
export const SUMMARY_WORDS = 150;
