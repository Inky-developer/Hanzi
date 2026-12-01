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

export const filterByWord = (sentences: SegmentedSentence[], word: string): ExampleSentence[] => {
	const sorted = sentences
		.filter(({ segmentation }) => segmentation.includes(word))
		.sort((a, b) => a.segmentation.length - b.segmentation.length);
	return sorted.slice(0, EXAMPLE_SENTENCES_PER_ENTRY).map(({ sentence }) => sentence);
};

const addSentences = (sentences: ExampleSentence[], dictEntries: DictEntry[]): DictEntry[] => {
	const dictionary = Dictionary.fromStorage(dictEntries);

	const segmentationStart = performance.now();
	const segmented: SegmentedSentence[] = sentences.map((sentence) => ({
		segmentation: segmentText(dictionary, sentence.chinese),
		sentence
	}));
	console.log(`segmented example sentences in ${(performance.now() - segmentationStart) / 1000} s`);
	return dictEntries.map((entry) => {
		const matchingSentences = filterByWord(segmented, entry.text);
		return { ...entry, exampleSentences: nonEmpty(matchingSentences) };
	});
};

export default (path: string, dictEntries: DictEntry[]): DictEntry[] => {
	const sentences: ExampleSentence[] = JSON.parse(readFileSync(path, 'utf8'));

	return addSentences(sentences, dictEntries);
};
