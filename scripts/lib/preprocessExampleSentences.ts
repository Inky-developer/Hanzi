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

/**
 * Rates sentences according to their estimated usefulness in the dictionary.
 * Sentences with simpler words are rated higher.
 */
const sentenceQuality = (dictionary: Dictionary, sentence: SegmentedSentence): number => {
	let knownChars = 0;
	const probabilityLog = sentence.segmentation.map((segment) => {
		const frequency = dictionary.lookup(segment)?.wordFrequency;
		knownChars += frequency ? 1 : 0;
		return frequency ? Math.log(frequency) : 0;
	});
	const probability = probabilityLog.reduce((acc, prob) => acc + prob, 0);
	return probability / knownChars;
};

const filterAndSortSentences = (
	dictionary: Dictionary,
	sentences: SegmentedSentence[]
): ExampleSentence[] => {
	const sorted = sentences.sort(
		(a, b) => sentenceQuality(dictionary, b) - sentenceQuality(dictionary, a)
	);
	return sorted.slice(0, EXAMPLE_SENTENCES_PER_ENTRY).map(({ sentence }) => sentence);
};

const addSentences = (sentences: ExampleSentence[], dictionary: Dictionary): DictEntry[] => {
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
	return dictionary.entries.map((entry) => {
		const matchingSentences = filterAndSortSentences(dictionary, byWord.get(entry.text) ?? []);
		return { ...entry, exampleSentences: nonEmpty(matchingSentences) };
	});
};

export default (path: string, dictEntries: DictEntry[]): DictEntry[] => {
	const sentences: ExampleSentence[] = JSON.parse(readFileSync(path, 'utf8'));

	const start = performance.now();
	const dictionary = Dictionary.fromStorage(dictEntries);
	const withSentences = addSentences(sentences, dictionary);
	console.log(`added examples sentences in ${(performance.now() - start) / 1000} s`);
	return withSentences;
};
