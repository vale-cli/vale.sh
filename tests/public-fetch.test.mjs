import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
	MAX_BYTES,
	checkAddress,
	cutFeed,
	fetchPublic,
	isPrivate
} from '../src/lib/server/public-fetch.ts';

const publicDns = async () => ['93.184.215.14'];

test('private, local, and reserved addresses are refused', () => {
	for (const ip of [
		'127.0.0.1',
		'10.1.2.3',
		'172.20.0.1',
		'192.168.1.1',
		'169.254.169.254',
		'100.64.0.1',
		'0.0.0.0',
		'::1',
		'::',
		'fd00::1',
		'fe80::1',
		'::ffff:127.0.0.1',
		'not an ip'
	]) {
		assert.ok(isPrivate(ip), ip);
	}
	for (const ip of ['93.184.215.14', '8.8.8.8', '2606:4700::1111', '::ffff:8.8.8.8']) {
		assert.ok(!isPrivate(ip), ip);
	}
});

test('only public http and https addresses on the usual ports pass', async () => {
	assert.equal(
		(await checkAddress('https://example.com/feed', publicDns)).href,
		'https://example.com/feed'
	);
	await assert.rejects(checkAddress('file:///etc/passwd', publicDns), /Only http and https/);
	await assert.rejects(checkAddress('ftp://example.com/', publicDns), /Only http and https/);
	await assert.rejects(checkAddress('https://u:p@example.com/', publicDns), /sign-in/);
	await assert.rejects(checkAddress('http://example.com:8080/', publicDns), /usual web ports/);
	await assert.rejects(checkAddress('http://127.0.0.1/', publicDns), /public addresses/);
	await assert.rejects(checkAddress('http://[::1]/', publicDns), /public addresses/);
	await assert.rejects(checkAddress('nonsense', publicDns), /isn’t a web address/);

	// A name that resolves to a private address, even alongside a public one.
	const mixed = async () => ['93.184.215.14', '10.0.0.5'];
	await assert.rejects(checkAddress('https://intranet.example.com/', mixed), /public addresses/);
});

const respond = (body, init = {}) =>
	new Response(body, { status: 200, headers: { 'content-type': 'text/html' }, ...init });

test('a redirect is checked again before it is followed', async () => {
	const dns = async (host) => (host === 'inside.example.com' ? ['10.0.0.1'] : ['93.184.215.14']);
	const get = async (url) =>
		String(url).includes('outside')
			? new Response(null, { status: 302, headers: { location: 'https://inside.example.com/' } })
			: respond('<p>secret</p>');
	await assert.rejects(
		fetchPublic('https://outside.example.com/', { resolve: dns, get }),
		/public addresses/
	);
});

test('a page is returned with its final address and type', async () => {
	const get = async (url) =>
		String(url).endsWith('/old')
			? new Response(null, { status: 301, headers: { location: '/new' } })
			: respond('<rss/>', { headers: { 'content-type': 'application/rss+xml' } });
	const out = await fetchPublic('https://example.com/old', { resolve: publicDns, get });
	assert.deepEqual(out, {
		url: 'https://example.com/new',
		type: 'application/rss+xml',
		body: '<rss/>'
	});
});

test('endless redirects, other types, errors, and large bodies are refused', async () => {
	const loop = async () => new Response(null, { status: 302, headers: { location: '/again' } });
	await assert.rejects(
		fetchPublic('https://example.com/', { resolve: publicDns, get: loop }),
		/too many/
	);

	const image = async () => respond('x', { headers: { 'content-type': 'image/png' } });
	await assert.rejects(
		fetchPublic('https://example.com/', { resolve: publicDns, get: image }),
		/web page or a feed/
	);

	const missing = async () => respond('', { status: 404 });
	await assert.rejects(
		fetchPublic('https://example.com/', { resolve: publicDns, get: missing }),
		/answered 404/
	);

	const big = async () => respond(new Uint8Array(MAX_BYTES + 1));
	await assert.rejects(
		fetchPublic('https://example.com/', { resolve: publicDns, get: big }),
		/too large/
	);
});

test('a feed past the limit is cut after its last whole post, and closed', async () => {
	const item = (n) =>
		`<item><title>Post ${n}</title><description>${'x'.repeat(4000)}</description></item>`;
	const items = Array.from({ length: 700 }, (_, i) => item(i)).join('');
	const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title>Big</title>${items}</channel></rss>`;
	assert.ok(xml.length > MAX_BYTES);
	const get = async () => respond(xml, { headers: { 'content-type': 'application/xml' } });
	const out = await fetchPublic('https://example.com/atom.xml', { resolve: publicDns, get });
	assert.ok(out.body.length <= MAX_BYTES + 20);
	assert.ok(out.body.includes('<title>Post 0</title>'));
	assert.ok(!out.body.includes('<title>Post 699</title>'));
	assert.ok(out.body.endsWith('</item></channel></rss>'));

	// A page that large is still refused, and so is a feed with no whole post in reach.
	const page = async () => respond(xml, { headers: { 'content-type': 'text/html' } });
	await assert.rejects(
		fetchPublic('https://example.com/', { resolve: publicDns, get: page }),
		/too large/
	);
	assert.equal(cutFeed('<rss><channel><item><title>Half'), null);
	assert.equal(
		cutFeed('<feed><entry>A</entry><entry>B</entry><entry>Ha'),
		'<feed><entry>A</entry><entry>B</entry></feed>'
	);
});
