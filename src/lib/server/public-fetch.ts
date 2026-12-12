/**
 * Fetches a public web page or feed for the browser tools, which can't read
 * another site themselves. Only public addresses are fetched, each redirect is
 * checked again, and the body is capped. Nothing is stored or logged.
 */
import { lookup as dnsLookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';

export class FetchError extends Error {
	status: number;
	constructor(message: string, status = 400) {
		super(message);
		this.status = status;
	}
}

// Addresses that aren't on the public internet.
const blocked = new BlockList();
for (const [net, bits] of [
	['0.0.0.0', 8],
	['10.0.0.0', 8],
	['100.64.0.0', 10],
	['127.0.0.0', 8],
	['169.254.0.0', 16],
	['172.16.0.0', 12],
	['192.0.0.0', 24],
	['192.168.0.0', 16],
	['198.18.0.0', 15],
	['224.0.0.0', 3]
] as const) {
	blocked.addSubnet(net, bits, 'ipv4');
}
for (const [net, bits] of [
	['::', 127],
	['64:ff9b::', 96],
	['fc00::', 7],
	['fe80::', 10],
	['ff00::', 8]
] as const) {
	blocked.addSubnet(net, bits, 'ipv6');
}

/** Whether an IP address is private, local, or reserved. */
export function isPrivate(ip: string): boolean {
	const v = isIP(ip);
	if (v === 4) return blocked.check(ip, 'ipv4');
	if (v !== 6) return true;
	// An IPv4 address written as IPv6.
	const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
	if (mapped) return blocked.check(mapped[1], 'ipv4');
	return blocked.check(ip, 'ipv6');
}

export type Lookup = (host: string) => Promise<string[]>;

const lookup: Lookup = async (host) =>
	(await dnsLookup(host, { all: true, verbatim: true })).map((a) => a.address);

/** The address as a URL, if it may be fetched at all. */
export async function checkAddress(address: string, resolve: Lookup = lookup): Promise<URL> {
	let url: URL;
	try {
		url = new URL(address);
	} catch {
		throw new FetchError('That isn’t a web address.');
	}
	if (url.protocol !== 'https:' && url.protocol !== 'http:') {
		throw new FetchError('Only http and https addresses can be read.');
	}
	if (url.username || url.password) throw new FetchError('Leave the sign-in out of the address.');
	if (url.port && url.port !== '80' && url.port !== '443') {
		throw new FetchError('Only addresses on the usual web ports can be read.');
	}

	const host = url.hostname.replace(/^\[|\]$/g, '');
	let ips: string[];
	try {
		ips = isIP(host) ? [host] : await resolve(host);
	} catch {
		throw new FetchError(`“${url.hostname}” couldn’t be found.`, 502);
	}
	if (!ips.length || ips.some(isPrivate)) {
		throw new FetchError('Only public addresses can be read.', 403);
	}
	return url;
}

export const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 6000;
const TYPES = /html|xml|rss|atom/i;

export type Fetched = { url: string; type: string; body: string };

/** Fetches a public page or feed, following at most a few redirects. */
export async function fetchPublic(
	address: string,
	{ resolve = lookup, get = fetch }: { resolve?: Lookup; get?: typeof fetch } = {}
): Promise<Fetched> {
	let url = await checkAddress(address, resolve);
	const signal = AbortSignal.timeout(TIMEOUT_MS);

	for (let hops = 0; ; hops++) {
		let res: Response;
		try {
			res = await get(url, {
				redirect: 'manual',
				signal,
				headers: {
					accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, text/html',
					'user-agent': 'vale.sh voice builder (+https://vale.sh/tools/voice-builder)'
				}
			});
		} catch {
			throw new FetchError(`${url.hostname} didn’t answer.`, 502);
		}

		if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
			if (hops >= MAX_REDIRECTS)
				throw new FetchError('That address redirects too many times.', 502);
			url = await checkAddress(new URL(res.headers.get('location')!, url).href, resolve);
			continue;
		}
		if (!res.ok) throw new FetchError(`${url.hostname} answered ${res.status}.`, 502);

		const type = res.headers.get('content-type') ?? '';
		if (!TYPES.test(type)) throw new FetchError('That address isn’t a web page or a feed.', 415);
		// A feed past the limit is read in part: its newest posts come first.
		const feed = !/html/i.test(type);
		if (!feed && Number(res.headers.get('content-length') ?? 0) > MAX_BYTES) {
			throw new FetchError('That page is too large to read.', 413);
		}
		return { url: url.href, type, body: await capped(res, feed) };
	}
}

/**
 * The body as text, refused past MAX_BYTES; a feed is cut there instead, after
 * its last whole post.
 */
async function capped(res: Response, feed = false): Promise<string> {
	if (!res.body) return '';
	const reader = res.body.getReader();
	const chunks: Uint8Array[] = [];
	let size = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		if (size + value.byteLength > MAX_BYTES) {
			await reader.cancel();
			if (!feed) throw new FetchError('That page is too large to read.', 413);
			chunks.push(value.subarray(0, MAX_BYTES - size));
			size = MAX_BYTES;
			const cut = cutFeed(join(chunks, size));
			if (cut === null) throw new FetchError('That feed is too large to read.', 413);
			return cut;
		}
		size += value.byteLength;
		chunks.push(value);
	}
	return join(chunks, size);
}

function join(chunks: Uint8Array[], size: number): string {
	const all = new Uint8Array(size);
	let at = 0;
	for (const c of chunks) {
		all.set(c, at);
		at += c.byteLength;
	}
	return new TextDecoder().decode(all);
}

/** A feed cut after its last whole post and closed, or null when none is whole. */
export function cutFeed(text: string): string | null {
	const item = text.lastIndexOf('</item>');
	const entry = text.lastIndexOf('</entry>');
	if (item < 0 && entry < 0) return null;
	if (entry > item) return `${text.slice(0, entry + '</entry>'.length)}</feed>`;
	const close = /<rdf:RDF\b/.test(text) ? '</rdf:RDF>' : '</channel></rss>';
	return `${text.slice(0, item + '</item>'.length)}${close}`;
}
