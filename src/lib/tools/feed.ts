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

/** A Medium writer's or publication's feed, for an address on medium.com. */
function mediumFeed(url: URL): string | null {
	if (url.hostname !== 'medium.com') return null;
	const name = /^\/(@?[^/]+)/.exec(url.pathname)?.[1];
	return name && name !== 'feed' ? `${url.origin}/feed/${name}` : null;
}

/** Where to look when a page links no feed: beside it, then at the root. */
export function guesses(address: string): string[] {
	const url = new URL(address);
	// Medium serves a writer's feed at /feed/@name, and a publication's at /feed/name.
	const medium = mediumFeed(url);
	if (medium) return [medium];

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

// What a post's page holds besides the post: navigation, the byline, charts.
const FURNITURE =
	'script, style, noscript, template, svg, nav, aside, header, footer, form, button, figure, table, iframe';

/** The text of an HTML fragment. */
const textOf = (html: string) =>
	parse(`<!doctype html><html><body>${html}</body></html>`, 'text/html').body?.textContent ?? '';

/**
 * A post's own text from its page: the longest `article`, or else `main`,
 * without the page's furniture.
 */
export function articleHtml(html: string): string {
	const doc = parse(html, 'text/html');
	const articles = [...doc.querySelectorAll('article')];
	const root =
		articles.sort((a, b) => (b.textContent ?? '').length - (a.textContent ?? '').length)[0] ??
		doc.querySelector('main') ??
		doc.body;
	if (!root) return '';
	for (const el of [...root.querySelectorAll(FURNITURE)]) el.remove();
	return (root.innerHTML ?? '').trim();
}

/**
 * The feed's posts, with a summary replaced by the post from its own page.
 * Pages are read a few at a time; one that fails keeps its summary.
 */
async function filled(
	posts: Post[],
	get: (url: string) => Promise<Fetched>,
	limit: number
): Promise<Post[]> {
	const out = posts.slice(0, limit);
	let next = 0;
	const work = async () => {
		while (next < out.length) {
			const i = next++;
			const post = out[i];
			const words = wordCount(textOf(post.html));
			if (!post.link || words >= SUMMARY_WORDS) continue;
			try {
				const page = await get(post.link);
				if (isFeed(page)) continue;
				const html = articleHtml(page.body);
				if (wordCount(textOf(html)) > words) out[i] = { ...post, html };
			} catch {
				// The summary stands.
			}
		}
	};
	await Promise.all(Array.from({ length: 4 }, work));
	return out;
}

/**
 * A blog's posts from the address of the blog, a post, or the feed itself.
 * `get` fetches through the server; it throws on a refused or failed fetch.
 * At most `limit` posts are returned.
 */
export async function fromBlog(
	address: string,
	get: (url: string) => Promise<Fetched>,
	limit = 40
): Promise<Blog> {
	const tried = new Set<string>();
	const tryFeed = async (url: string, fetched?: Fetched): Promise<Blog | null> => {
		if (tried.has(url)) return null;
		tried.add(url);
		try {
			const f = fetched ?? (await get(url));
			if (!isFeed(f)) return null;
			const { title, posts } = readFeed(f.body, f.url);
			return posts.length ? { feed: f.url, title, posts: await filled(posts, get, limit) } : null;
		} catch {
			return null;
		}
	};

	// Medium refuses a server its pages, and serves it the feed.
	let url: URL | null = null;
	try {
		url = new URL(address);
	} catch {
		// get() says what is wrong with it.
	}
	const medium = url && mediumFeed(url);
	if (medium) {
		const blog = await tryFeed(medium);
		if (blog) return blog;
	}

	const first = await get(address);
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
