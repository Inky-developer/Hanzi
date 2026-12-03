import { EXAMPLE_SENTENCES_PER_ENTRY, type ExampleSentence } from '$lib/dictionary/exampleSentence';
import type { DictEntry } from '$lib/dictionary/types';
import { readFileSync } from 'fs';
import { segmentText } from '$lib/dictionary/segmentation';
import { Dictionary } from '$lib/dictionary/dictionary';
import { nonEmpty } from '$lib/utils/types';

type SegmentedSentence = {
	segmentation: string[];
	sentence: ExampleSentence;
};

export const filterAndSortSentences = (sentences: SegmentedSentence[]): ExampleSentence[] => {
	const sorted = sentences.sort((a, b) => a.segmentation.length - b.segmentation.length);
	return sorted.slice(0, EXAMPLE_SENTENCES_PER_ENTRY).map(({ sentence }) => sentence);
};

const addSentences = (sentences: ExampleSentence[], dictEntries: DictEntry[]): DictEntry[] => {
	const dictionary = Dictionary.fromStorage(dictEntries);

	const segmented: SegmentedSentence[] = sentences.map((sentence) => ({
		segmentation: segmentText(dictionary, sentence.chinese),
		sentence
	}));

	const byWord: Map<string, SegmentedSentence[]> = new Map();
	segmented.forEach((sentence) => {
		sentence.segmentation.forEach((part) => {
			const existing = byWord.get(part) ?? [];
			existing.push(sentence);
			byWord.set(part, existing);
		});
	});
	return dictEntries.map((entry) => {
		const matchingSentences = filterAndSortSentences(byWord.get(entry.text) ?? []);
		return { ...entry, exampleSentences: nonEmpty(matchingSentences) };
	});
};

export default (path: string, dictEntries: DictEntry[]): DictEntry[] => {
	const sentences: ExampleSentence[] = JSON.parse(readFileSync(path, 'utf8'));

	const start = performance.now();
	const withSentences = addSentences(sentences, dictEntries);
	console.log(`added examples sentences in ${(performance.now() - start) / 1000} s`);
	return withSentences;
};
