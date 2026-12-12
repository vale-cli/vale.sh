import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOMParser } from 'linkedom';
import {
	FeedError,
	feedLinks,
	fromBlog,
	guesses,
	isFeed,
	readFeed
} from '../../src/lib/tools/feed.ts';

// The browser's parser, for Node.
globalThis.DOMParser = DOMParser;

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel>
	<title>A &amp; B</title>
	<item>
		<title>First post</title>
		<link>https://example.com/first</link>
		<description>A summary.</description>
		<content:encoded><![CDATA[<p>The <b>whole</b> post.</p>]]></content:encoded>
	</item>
	<item>
		<title>Second post</title>
		<link>/second</link>
		<description>&lt;p&gt;Only a summary.&lt;/p&gt;</description>
	</item>
</channel>
</rss>`;

const ATOM = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
	<title>Notes</title>
	<entry>
		<title>Escaped</title>
		<link rel="self" href="/self"/>
		<link rel="alternate" href="/escaped"/>
		<content type="html">&lt;p&gt;Escaped body.&lt;/p&gt;</content>
	</entry>
	<entry>
		<title>Inline</title>
		<link href="https://example.com/inline"/>
		<content type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml"><p>Inline body.</p></div></content>
	</entry>
	<entry>
		<title>Empty</title>
	</entry>
</feed>`;

test('an RSS feed gives each post’s full content, or its description', () => {
	const { title, posts } = readFeed(RSS, 'https://example.com/feed.xml');
	assert.equal(title, 'A & B');
	assert.deepEqual(posts, [
		{
			title: 'First post',
			link: 'https://example.com/first',
			html: '<p>The <b>whole</b> post.</p>'
		},
		{ title: 'Second post', link: 'https://example.com/second', html: '<p>Only a summary.</p>' }
	]);
});

test('an Atom feed gives escaped and inline content, and drops an empty entry', () => {
	const { title, posts } = readFeed(ATOM, 'https://example.com/atom.xml');
	assert.equal(title, 'Notes');
	assert.equal(posts.length, 2);
	assert.equal(posts[0].link, 'https://example.com/escaped');
	assert.equal(posts[0].html, '<p>Escaped body.</p>');
	assert.equal(posts[1].link, 'https://example.com/inline');
	assert.match(posts[1].html, /<p>Inline body\.<\/p>/);
});

test('a feed is told from a page by its type or its first element', () => {
	assert.ok(isFeed({ url: '', type: 'application/rss+xml', body: '' }));
	assert.ok(isFeed({ url: '', type: 'text/plain', body: RSS }));
	assert.ok(isFeed({ url: '', type: 'text/xml', body: '<feed/>' }));
	assert.ok(!isFeed({ url: '', type: 'text/html', body: '<html></html>' }));
	assert.ok(!isFeed({ url: '', type: 'application/xhtml+xml', body: '<html></html>' }));
});

test('a page’s feed links are found and made absolute', () => {
	const html = `<html><head>
		<link rel="alternate" type="application/rss+xml" href="/feed.xml">
		<link rel="alternate" type="application/atom+xml" href="https://cdn.example.com/atom.xml">
		<link rel="alternate" hreflang="fr" href="/fr/">
		<link rel="stylesheet" href="/site.css">
	</head></html>`;
	assert.deepEqual(feedLinks(html, 'https://example.com/blog/'), [
		'https://example.com/feed.xml',
		'https://cdn.example.com/atom.xml'
	]);
});

test('without a link, the usual feed paths are tried beside the page and at the root', () => {
	const out = guesses('https://example.com/blog');
	assert.equal(out[0], 'https://example.com/blog/feed');
	assert.ok(out.includes('https://example.com/blog/index.xml'));
	assert.ok(out.includes('https://example.com/rss.xml'));
	assert.deepEqual(guesses('https://medium.com/@valelint'), ['https://medium.com/feed/@valelint']);
});

test('a blog’s posts come from the feed its page links to', async () => {
	const pages = {
		'https://example.com/': {
			type: 'text/html',
			body: '<link rel="alternate" type="application/rss+xml" href="/rss">'
		},
		'https://example.com/rss': { type: 'application/rss+xml', body: RSS }
	};
	const asked = [];
	const get = async (url) => {
		asked.push(url);
		if (!pages[url]) throw new FeedError('404');
		return { url, ...pages[url] };
	};
	const blog = await fromBlog('https://example.com/', get);
	assert.equal(blog.feed, 'https://example.com/rss');
	assert.equal(blog.posts.length, 2);
	assert.deepEqual(asked, ['https://example.com/', 'https://example.com/rss']);
});

test('a blog with no linked feed is found at a usual path, and one with none says so', async () => {
	const get = async (url) => {
		if (url === 'https://example.com/') return { url, type: 'text/html', body: '<p>Home</p>' };
		if (url === 'https://example.com/index.xml')
			return { url, type: 'application/xml', body: ATOM };
		throw new FeedError('404');
	};
	assert.equal((await fromBlog('https://example.com/', get)).feed, 'https://example.com/index.xml');

	const none = async (url) => {
		if (url === 'https://example.com/') return { url, type: 'text/html', body: '<p>Home</p>' };
		throw new FeedError('404');
	};
	await assert.rejects(fromBlog('https://example.com/', none), /No feed was found/);
});
