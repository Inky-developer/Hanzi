import type { StoredDictEntry, KeyedStrokeData } from '$lib/dictionary/types';
import parseHanzi, { type StrokedDictEntry } from './parseDicts.ts';

export type Result = {
	entries: StoredDictEntry[];
	strokes: KeyedStrokeData[];
};

const splitData = (combined: StrokedDictEntry[]): Result => {
	const entries: StoredDictEntry[] = [];
	const strokes: KeyedStrokeData[] = [];

	combined.forEach((entry) => {
		if (entry.type === 'hanzi' && entry.strokeData !== undefined) {
			const { strokeData, ...rest } = entry;
			strokes.push({ ...strokeData, char: entry.text });
			entries.push(rest);
		} else {
			entries.push(entry);
		}
	});

	return { entries, strokes };
};

export const preprocessDictEntries = async (dictPath: string): Promise<Result> => {
	const combinedData = await parseHanzi(dictPath);
	return splitData(combinedData);
};
