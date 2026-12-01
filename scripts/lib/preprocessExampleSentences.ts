import { type ExampleSentence, filterByWord } from '../../src/lib/dictionary/exampleSentence.ts';
import type { DictEntry } from '$lib/dictionary/types';
import { readFileSync } from 'fs';

const filterSentences = (
	sentences: ExampleSentence[],
	dictEntries: DictEntry[]
): ExampleSentence[] => {
	const keptSentences: Map<ExampleSentence, boolean> = new Map();
	dictEntries.forEach((entry) => {
		const matchingSentences = filterByWord(sentences, entry.text);
		matchingSentences.forEach((it) => keptSentences.set(it, true));
	});
	return sentences.filter((it) => keptSentences.get(it) === true);
};

export default (path: string, dictEntries: DictEntry[]): ExampleSentence[] => {
	const sentences: ExampleSentence[] = JSON.parse(readFileSync(path, 'utf8'));
	const filtered = filterSentences(sentences, dictEntries);
	console.log(`${filtered.length} example sentences`);
	return filtered;
};
