import { loadDictionary } from '#lib/dictionary/loadDictionary.ts';
import type { RequestHandler } from './$types';

export const prerender = true;

export const GET: RequestHandler = async ({ fetch }) => {
	const dictionary = await loadDictionary(fetch);
	return Response.json(
		dictionary.entries
			.filter((it) => it.type === 'hanzi' && it.hskLevel !== null)
			.map((it) => it.text)
			.slice(0, 1000)
	);
};
