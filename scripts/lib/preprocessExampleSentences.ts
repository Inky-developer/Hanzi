import {
	EXAMPLE_SENTENCES_PER_ENTRY,
	type ExampleSentence
} from '#lib/dictionary/exampleSentence.ts';
import type { StoredDictEntry } from '#lib/dictionary/types.ts';
import { readFileSync } from 'fs';
import { segmentText } from '#lib/dictionary/segmentation.ts';
import { Dictionary } from '#lib/dictionary/dictionary.ts';
import { nonEmpty } from '#lib/utils/types.ts';

type SegmentedSentence = {
	segmentation: string[];
	sentence: ExampleSentence;
};

// Cost for sentence quality per word
const WORD_COUNT_COST = Math.log(10) / 10;
// Cost for a subsequent sentence reusing words of a previous sentence, per word
const REPEATED_WORD_COST = Math.log(3);
// Cost for a sentence to be really short
const SHORT_SENTENCE_COST = Math.log(10) / 2;
// Sentences up to and including this length are considered short
const SHORT_SENTENCE_LENGTH = 3;
// Cost for sentences that are not longer than the previously chosen sentence
const NOT_LONGER_COST = Math.log(3) / 2;

const isHanziText = (segment: string): boolean => /\p{Script=Han}/u.test(segment);
const isPunctuation = (segment: string): boolean => /^[\p{P}\p{S}\p{Z}]+$/u.test(segment);

/**
 * Rates sentences according to their estimated usefulness in the dictionary.
 * Sentences with simpler words are rated higher.
 */
const sentenceQuality = (dictionary: Dictionary, entry: string, segments: string[]): number => {
	const relevantWords = segments
		.filter((word) => word !== entry && !isPunctuation(word))
		.map((it) => dictionary.lookup(it));
	if (relevantWords.length === 0) return -10;

	const probabilityLog = relevantWords.map((entry) =>
		entry?.wordFrequency ? Math.log(entry.wordFrequency) : -15
	);

	const probability = Math.min(...probabilityLog);
	const wordCountPenalty = -relevantWords.length * WORD_COUNT_COST;
	const shortSentencePenalty =
		-Math.max(SHORT_SENTENCE_LENGTH - relevantWords.length, 0) * SHORT_SENTENCE_COST;
	return probability + wordCountPenalty + shortSentencePenalty;
};

const withoutPunctuation = (text: string): string => text.replace(/[\p{P}\p{S}\s]/gu, '');

// Chooses the highest rated sentences according to their quality field,
// and tries to avoid choosing similar sentences by adding penalties for using words of
// previously chosen sentences
const chooseSentences = (
	dictionary: Dictionary,
	entryText: string,
	sentences: SegmentedSentence[]
): ExampleSentence[] => {
	const chosenSentences: ExampleSentence[] = [];

	let candidates = sentences.map(({ sentence, segmentation }) => ({
		sentence,
		segmentation,
		quality: sentenceQuality(dictionary, entryText, segmentation)
	}));
	for (let i = 0; i < EXAMPLE_SENTENCES_PER_ENTRY; i++) {
		candidates.sort((a, b) => a.quality - b.quality);
		const chosen = candidates.pop();
		if (chosen === undefined) {
			break;
		}
		// Some sentences are translated into multiple variants of chinese, but have the same english.
		// Others only differ in punctuation, e.g. "工作。" and "工作！".
		const chosenChinese = withoutPunctuation(chosen.sentence.chinese);
		candidates = candidates.filter(
			(candidate) =>
				candidate.sentence.english !== chosen.sentence.english &&
				withoutPunctuation(candidate.sentence.chinese) !== chosenChinese
		);

		chosenSentences.push(chosen.sentence);

		const usedWords: Set<string> = new Set();
		chosen.segmentation.forEach((segment) => {
			const shouldCount = isHanziText(segment) && segment !== entryText;
			if (shouldCount) {
				usedWords.add(segment);
			}
		});

		candidates.forEach((candidate) => {
			const numRepeated = candidate.segmentation.reduce(
				(acc, text) => acc + (usedWords.has(text) ? 1 : 0),
				0
			);
			let penalty = -numRepeated * REPEATED_WORD_COST;
			if (candidate.segmentation.length <= chosen.segmentation.length) {
				penalty -= NOT_LONGER_COST;
			}
			candidate.quality += penalty;
		});
	}

	return chosenSentences;
};

const addSentences = (sentences: ExampleSentence[], dictionary: Dictionary): StoredDictEntry[] => {
	const segmented: SegmentedSentence[] = sentences.map((sentence) => {
		const segments = segmentText(dictionary, sentence.chinese);
		return {
			segmentation: segments,
			sentence
		};
	});

	const byWord: Map<string, SegmentedSentence[]> = new Map();
	segmented.forEach((sentence) => {
		const uniqueSegments = [...new Set(sentence.segmentation)];
		uniqueSegments.forEach((part) => {
			const existing = byWord.get(part) ?? [];
			existing.push(sentence);
			byWord.set(part, existing);
		});
	});
	return dictionary.entries.map((entry) => {
		const matchingSentences = chooseSentences(dictionary, entry.text, byWord.get(entry.text) ?? []);
		return { ...entry, exampleSentences: nonEmpty(matchingSentences) };
	});
};

const BLOCKED_CHARACTERS = /["']/;
const filterExampleSentences = (sentences: ExampleSentence[]): ExampleSentence[] => {
	return sentences.filter((sentence) => !BLOCKED_CHARACTERS.test(sentence.chinese));
};

export default (path: string, dictEntries: StoredDictEntry[]): StoredDictEntry[] => {
	const sentences: ExampleSentence[] = filterExampleSentences(
		JSON.parse(readFileSync(path, 'utf8'))
	);

	const start = performance.now();
	const dictionary = Dictionary.fromStorage({ entries: dictEntries, components: [] });
	const withSentences = addSentences(sentences, dictionary);
	console.log(`added examples sentences in ${(performance.now() - start) / 1000} s`);
	return withSentences;
};
