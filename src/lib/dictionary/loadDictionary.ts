import { Dictionary } from '#lib/dictionary/dictionary.ts';
import { asset, resolve } from '$app/paths';
import { Strokes } from '#lib/dictionary/strokes.ts';
import type { KeyedStrokeData, StrokeData } from '#lib/dictionary/types.ts';

let cachedDictionary: Promise<Dictionary> | undefined;
let cachedStrokes: Promise<Strokes> | undefined;
const cachedCharStrokes = new Map<string, Promise<StrokeData | undefined>>();

/** Loads the dictionary once and reuses it for all subsequent calls. */
export const loadDictionary = (fetch: typeof globalThis.fetch): Promise<Dictionary> =>
	(cachedDictionary ??= fetch(asset('generated/data.json'))
		.then((resp) => resp.json())
		.then((data) => Dictionary.fromStorage(data))
		.catch((error) => {
			cachedDictionary = undefined;
			throw error;
		}));

export const loadStrokes = (fetch: typeof globalThis.fetch): Promise<Strokes> =>
	(cachedStrokes ??= fetch(asset('generated/strokes.json'))
		.then((resp) => resp.json())
		.then((data: KeyedStrokeData[]) => Strokes.fromStrokes(data))
		.catch((error) => {
			cachedStrokes = undefined;
			throw error;
		}));

export const loadCharStrokes = (char: string): Promise<StrokeData | undefined> => {
	const cached = cachedCharStrokes.get(char);
	if (cached !== undefined) return cached;

	const strokes = fetch(resolve('/(api)/api/stroke/[hanzi].json', { hanzi: char }))
		.then((res): Promise<StrokeData> | undefined => (res.ok ? res.json() : undefined))
		.catch((error) => {
			cachedCharStrokes.delete(char);
			throw error;
		});
	cachedCharStrokes.set(char, strokes);
	return strokes;
};
