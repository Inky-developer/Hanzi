import { preprocessDictEntries } from './lib/preprocessDictEntries.ts';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createWriteStream, existsSync, mkdirSync } from 'node:fs';
import { appendFile, copyFile, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { joinExampleSentences, type ExampleSentenceSources } from './lib/joinExampleSentences.ts';
import preprocessExampleSentences from './lib/preprocessExampleSentences.ts';
import type { StoredData } from '#lib/dictionary/types.ts';

const DOWNLOAD_DIR = 'data/';
const HANZI_PATH = join(DOWNLOAD_DIR, 'dictionary_char.jsonl');
const WORD_PATH = join(DOWNLOAD_DIR, 'dictionary_word.jsonl');
const COMBINED_PATH = join(DOWNLOAD_DIR, 'dictionary.jsonl');

const HANZI_URL = 'https://data.dong-chinese.com/dump/dictionary_char_2025-12-27.jsonl';
const WORD_URL = 'https://data.dong-chinese.com/dump/dictionary_word_2025-12-27.jsonl';

const TATOEBA_EXPORT_URL = 'https://downloads.tatoeba.org/exports/per_language';
const TATOEBA_EXPORTS: ExampleSentenceSources = {
	links: 'cmn/cmn-eng_links',
	mandarinSentences: 'cmn/cmn_sentences_detailed',
	englishSentences: 'eng/eng_sentences_detailed',
	mandarinSpeakers: 'cmn/cmn_user_languages',
	englishSpeakers: 'eng/eng_user_languages',
	mandarinTags: 'cmn/cmn_tags',
	mandarinTranscriptions: 'cmn/cmn_transcriptions'
};
const tatoebaExportPath = (exportName: string): string =>
	join(DOWNLOAD_DIR, `${basename(exportName)}.tsv`);
const EXAMPLE_SENTENCE_SOURCES = Object.fromEntries(
	Object.entries(TATOEBA_EXPORTS).map(([source, exportName]) => [
		source,
		tatoebaExportPath(exportName)
	])
) as ExampleSentenceSources;
const COMBINED_SENTENCES_PATH = join(DOWNLOAD_DIR, 'examples_sentences.json');

const downloadDict = async (url: string, path: string): Promise<void> => {
	if (existsSync(path)) {
		console.log(`Reusing dump at ${path}`);
		return;
	}

	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Unable to download ${url}: ${response.status} ${response.statusText}`);
	}

	console.log(`Downloading dump to ${path}`);
	await writeFile(path, Buffer.from(await response.arrayBuffer()));
};

const combine = async () => {
	await copyFile(HANZI_PATH, COMBINED_PATH);
	await appendFile(COMBINED_PATH, await readFile(WORD_PATH));
	await Promise.all([HANZI_PATH, WORD_PATH].map((it) => rm(it)));
};

const downloadFullDictionary = async (): Promise<void> => {
	if (existsSync(COMBINED_PATH)) {
		console.log(`Reusing dump at ${COMBINED_PATH}`);
		return;
	}
	await Promise.all(
		[
			[HANZI_URL, HANZI_PATH],
			[WORD_URL, WORD_PATH]
		].map(([url, path]) => downloadDict(url, path))
	);
	await combine();
};

/**
 * Downloads a bzip2-compressed file and stores it decompressed at `path`.
 * Requires the `bunzip2` executable to be available.
 */
const downloadBzip2 = async (url: string, path: string): Promise<void> => {
	if (existsSync(path)) {
		return;
	}

	const response = await fetch(url);
	if (!response.ok) {
		throw new Error(`Unable to download ${url}: ${response.status} ${response.statusText}`);
	}

	console.log(`Downloading dump to ${path}`);
	const compressed = Buffer.from(await response.arrayBuffer());
	const incompletePath = `${path}.part`;
	const bunzip2 = spawn('bunzip2', ['-c'], { stdio: ['pipe', 'pipe', 'inherit'] });
	const [[exitCode]] = await Promise.all([
		once(bunzip2, 'close'),
		pipeline(bunzip2.stdout, createWriteStream(incompletePath)),
		new Promise<void>((resolve, reject) =>
			bunzip2.stdin.end(compressed, resolve).on('error', reject)
		)
	]);
	if (exitCode !== 0) {
		await rm(incompletePath, { force: true });
		throw new Error(`Unable to decompress ${url}: bunzip2 exited with code ${exitCode}`);
	}
	await rename(incompletePath, path);
};

const downloadExampleSentences = async (): Promise<void> => {
	await Promise.all(
		Object.values(TATOEBA_EXPORTS).map((exportName) =>
			downloadBzip2(`${TATOEBA_EXPORT_URL}/${exportName}.tsv.bz2`, tatoebaExportPath(exportName))
		)
	);
};

await mkdir(DOWNLOAD_DIR, { recursive: true });
await Promise.all([downloadFullDictionary(), downloadExampleSentences()]);

await joinExampleSentences(EXAMPLE_SENTENCE_SOURCES, COMBINED_SENTENCES_PATH);

const { entries, components, strokes } = await preprocessDictEntries(COMBINED_PATH);
const entriesWithSentences = preprocessExampleSentences(COMBINED_SENTENCES_PATH, entries);
const storedData: StoredData = { entries: entriesWithSentences, components };
mkdirSync('static/generated', { recursive: true });
await Promise.all([
	writeFile('static/generated/data.json', JSON.stringify(storedData)),
	writeFile('static/generated/strokes.json', JSON.stringify(strokes))
]);
