import type { StoredDictEntry, KeyedStrokeData, ComponentMeta } from '#lib/dictionary/types.ts';
import parseHanzi, { type StrokedComponentMeta, type StrokedDictEntry } from './parseDicts.ts';

export type Result = {
	entries: StoredDictEntry[];
	components: ComponentMeta[];
	strokes: KeyedStrokeData[];
};

const splitData = (
	combinedEntries: StrokedDictEntry[],
	combinedComponents: StrokedComponentMeta[]
): Result => {
	const entries: StoredDictEntry[] = [];
	const components: ComponentMeta[] = [];
	const strokes: KeyedStrokeData[] = [];

	combinedEntries.forEach((entry) => {
		if (entry.type === 'hanzi' && entry.strokeData !== undefined) {
			const { strokeData, ...rest } = entry;
			strokes.push({ ...strokeData, char: entry.text });
			entries.push(rest);
		} else {
			entries.push(entry);
		}
	});

	combinedComponents.forEach((component) => {
		const { strokeData, ...rest } = component;
		if (strokeData !== undefined) {
			strokes.push({ ...strokeData, char: rest.text });
		}
		components.push(rest);
	});

	return { entries, components, strokes };
};

export const preprocessDictEntries = async (dictPath: string): Promise<Result> => {
	const { entries, components } = await parseHanzi(dictPath);
	return splitData(entries, components);
};
