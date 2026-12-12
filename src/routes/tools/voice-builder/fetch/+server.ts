import { json } from '@sveltejs/kit';
import { FetchError, fetchPublic } from '$lib/server/public-fetch';
import type { RequestHandler } from './$types';

// A Netlify function: the page reads a blog's feed through it.
export const prerender = false;

export const GET: RequestHandler = async ({ url }) => {
	const address = url.searchParams.get('url') ?? '';
	const headers = { 'cache-control': 'no-store' };
	try {
		return json(await fetchPublic(address), { headers });
	} catch (e) {
		const status = e instanceof FetchError ? e.status : 502;
		const message = e instanceof FetchError ? e.message : 'That address couldn’t be read.';
		return json({ message }, { status, headers });
	}
};
