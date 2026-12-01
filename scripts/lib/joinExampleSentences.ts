import readLines from './readLines.ts';
import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import type { ExampleSentence } from '$lib/dictionary/exampleSentence';

/** Paths to the decompressed Tatoeba exports the example sentences are built from. */
export type ExampleSentenceSources = {
	links: string;
	mandarinSentences: string;
	englishSentences: string;
	mandarinSpeakers: string;
	englishSpeakers: string;
	mandarinTags: string;
	mandarinTranscriptions: string;
};

const NATIVE_SKILL_LEVEL = '5';
const UNRELIABLE_TAGS = new Set([
	'@needs native check',
	'@check',
	'@change',
	'@delete',
	'@translation check'
]);
const LATIN_OR_FULL_WIDTH = /[A-Za-z０-９Ａ-Ｚａ-ｚ]/;

const readRows = (path: string, onRow: (columns: string[]) => void): Promise<void> =>
	readLines(path, (line) => onRow(line.split('\t')));

/** Maps each Mandarin sentence id to the ids of its English translations. */
const parseLinks = async (path: string): Promise<Map<string, string[]>> => {
	const links = new Map<string, string[]>();
	await readRows(path, ([mandarinId, englishId]) => {
		const englishIds = links.get(mandarinId) ?? [];
		englishIds.push(englishId);
		links.set(mandarinId, englishIds);
	});
	return links;
};

const parseNativeSpeakers = async (path: string): Promise<Set<string>> => {
	const natives = new Set<string>();
	await readRows(path, ([, skillLevel, username]) => {
		if (skillLevel === NATIVE_SKILL_LEVEL) natives.add(username);
	});
	return natives;
};

const parseUnreliableIds = async (path: string): Promise<Set<string>> => {
	const ids = new Set<string>();
	await readRows(path, ([id, tag]) => {
		if (UNRELIABLE_TAGS.has(tag)) ids.add(id);
	});
	return ids;
};

/**
 * Tatoeba stores each Mandarin sentence in one script and provides the other script as a transcription,
 * so a sentence with a traditional transcription is written in simplified characters.
 */
const parseSimplifiedIds = async (path: string): Promise<Set<string>> => {
	const ids = new Set<string>();
	await readRows(path, ([id, , script]) => {
		if (script === 'Hant') ids.add(id);
	});
	return ids;
};

/** Reads the sentences written by one of `authors` that are accepted by `isWanted`, keyed by id. */
const parseSentences = async (
	path: string,
	authors: Set<string>,
	isWanted: (id: string, text: string) => boolean
): Promise<Map<string, string>> => {
	const sentences = new Map<string, string>();
	await readRows(path, ([id, , text, username]) => {
		if (authors.has(username) && isWanted(id, text)) sentences.set(id, text);
	});
	return sentences;
};

const shortest = (texts: string[]): string | undefined =>
	texts.reduce<string | undefined>(
		(best, text) => (best === undefined || text.length < best.length ? text : best),
		undefined
	);

const combineSentences = (
	links: Map<string, string[]>,
	mandarin: Map<string, string>,
	english: Map<string, string>
): ExampleSentence[] =>
	[...mandarin].flatMap(([id, chinese]) => {
		const translations = (links.get(id) ?? [])
			.map((englishId) => english.get(englishId))
			.filter((it): it is string => it !== undefined);
		const translation = shortest(translations);
		return translation === undefined ? [] : [{ chinese, english: translation }];
	});

/**
 * Joins Mandarin sentences with an English translation, keeping only simplified sentences
 * by native speakers that are not flagged as needing review.
 */
export const joinExampleSentences = async (
	sources: ExampleSentenceSources,
	outputPath: string
): Promise<void> => {
	if (existsSync(outputPath)) {
		console.log(`Reusing joined example sentences at ${outputPath}`);
		return;
	}

	const [links, mandarinNatives, englishNatives, unreliableIds, simplifiedIds] = await Promise.all([
		parseLinks(sources.links),
		parseNativeSpeakers(sources.mandarinSpeakers),
		parseNativeSpeakers(sources.englishSpeakers),
		parseUnreliableIds(sources.mandarinTags),
		parseSimplifiedIds(sources.mandarinTranscriptions)
	]);
	const linkedEnglishIds = new Set([...links.values()].flat());

	const [mandarin, english] = await Promise.all([
		parseSentences(
			sources.mandarinSentences,
			mandarinNatives,
			(id, text) =>
				links.has(id) &&
				simplifiedIds.has(id) &&
				!unreliableIds.has(id) &&
				!LATIN_OR_FULL_WIDTH.test(text)
		),
		parseSentences(sources.englishSentences, englishNatives, (id) => linkedEnglishIds.has(id))
	]);

	const combined = combineSentences(links, mandarin, english);
	await writeFile(outputPath, JSON.stringify(combined));
};
