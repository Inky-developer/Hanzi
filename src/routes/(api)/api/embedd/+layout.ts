import type { LayoutLoad } from './$types';
import { browser } from '$app/env';
import { loadDictionary } from '#lib/dictionary/loadDictionary.ts';

export const load: LayoutLoad = async ({ fetch }) => {
	const dictionary = browser ? loadDictionary(fetch) : null;
	return { dictionary };
};
