import {
	type Common,
	type StoredDictEntry,
	dictEntrySortFrequency,
	type Hanzi,
	type Meaning,
	meaningRanking,
	type ComponentType,
	type StrokeComponent,
	type StrokeData,
	type Word,
	type ComponentMeta
} from '#lib/dictionary/types.ts';
import readLines from './readLines.ts';
import { isNonEmpty, type NonEmpty, nonEmpty } from '#lib/utils/types.ts';

type StrokedHanzi = Hanzi & { strokeData?: StrokeData };

export type StrokedComponentMeta = ComponentMeta & { strokeData?: StrokeData };

export type StrokedDictEntry =
	Exclude<StoredDictEntry, { type: 'hanzi' }> | ({ type: 'hanzi' } & StrokedHanzi);

type Source = 'unicode' | 'academia-sinica' | 'makemeahanzi' | 'baxter-sagart' | 'dong-chinese';

type DictStrokeData = {
	/** SVG path per stroke */
	strokes: string[];
	/** Median points ([x, y]) per stroke */
	medians: [number, number][][];
};

type CharacterImage = {
	url?: string;
	source: 'academia-sinica' | 'dong-chinese' | 'makemeahanzi';
	description: string;
	type: 'Oracle' | 'Bronze' | 'Seal' | 'Clerical' | 'Regular';
	era: string;
	data?: DictStrokeData;
	/** Stroke indices per component */
	fragments?: number[][];
};

type CharacterComponent = {
	type: ComponentType[];
	character: string;
	hint?: string | null;
	isOldPronunciation?: boolean;
	isGlyphChanged?: boolean;
	isFromOriginalMeaning?: boolean;
};

type OldPronunciation = {
	pinyin?: string;
	/** Middle Chinese */
	MC: string;
	/** Old Chinese */
	OC?: string;
	gloss?: string;
	source?: 'baxter-sagart';
};

type CharacterStatistics = {
	hskLevel: number;
	movieWordCount?: number;
	movieWordCountPercent?: number;
	movieWordRank?: number;
	movieWordContexts?: number;
	movieWordContextsPercent?: number;
	bookWordCount?: number;
	bookWordCountPercent?: number;
	bookWordRank?: number;
	movieCharCount?: number;
	movieCharCountPercent?: number;
	movieCharRank?: number;
	movieCharContexts?: number;
	movieCharContextsPercent?: number;
	bookCharCount?: number;
	bookCharCountPercent?: number;
	bookCharRank?: number;
	topWords?: {
		word: string;
		share: number;
		trad: string;
		gloss: string;
	}[];
	pinyinFrequency?: number;
};

type Entry = {
	_id: string;
	char: string;
	// e.g. "U+3806"
	codepoint?: string;
	strokeCount?: number | string;
	sources?: Source[];
	gloss?: string;
	hint?: string;
	originalMeaning?: string;
	// I think that is an old dictionary
	shuowen?: string;
	isVerified?: boolean;
	variantOf?: string;
	simpVariants?: string[];
	tradVariants?: string[];
	variants?: {
		char: string | null;
		parts: string | null;
		source: 'academia-sinica';
	}[];
	components?: CharacterComponent[];
	images?: CharacterImage[] | null;
	data?: (DictStrokeData & { character?: string }) | null;
	fragments?: number[][] | null;
	comments?: { source: 'academia-sinica'; text: string }[];
	// Formatted as "name|url"
	customSources?: string[];
	oldPronunciations?: OldPronunciation[] | null;
	pinyinFrequencies?: { pinyin: string; count: number }[];
	statistics?: CharacterStatistics;
};

type WordEntryItem = {
	source?: 'unicode' | 'cedict';
	pinyin?: string;
	simpTrad?: 'both';
	definitions?: string[];
};

type WordEntry = {
	_id: string;
	simp: string;
	trad: string;
	gloss: string;
	items: WordEntryItem[];
	pinyinSearchString: string;
	statistics?: CharacterStatistics;
};

type DictionaryEntry = Entry | WordEntry;

/** Some common characters like 更 are marked as variants of obscure forms, so HSK characters are kept. */
const isNonHskVariant = (entry: Entry): boolean =>
	entry.variantOf !== undefined && mapHSK(entry.statistics?.hskLevel) === undefined;

/** Characters like 后 list themselves as their own simplified form and are kept. */
const isTraditionalOnly = (entry: Entry): boolean =>
	entry.simpVariants !== undefined && !entry.simpVariants.includes(entry.char);

const MAX_HSK_LEVEL = 9;
const mapHSK = (level: number | undefined): number | undefined => {
	if (level === undefined || level > MAX_HSK_LEVEL) {
		return undefined;
	}
	return level;
};

const CEDICT_REFERENCE = /(\p{Script=Han}+)(?:\|(\p{Script=Han}+))?/u;
const parseCEDICTReference = (ref: string): string => {
	const match = ref.match(CEDICT_REFERENCE);
	if (!match) return ref;
	const [, trad, simp] = match;
	return simp ?? trad;
};

// Matches only definitions that are simple single word enumerations
const SIMPLE_ENUMERATION = /^([a-z]+\s*,\s*)+[a-z]+\s*$/i;
const DEFINITION_COMMA_SPLIT = /\s*,\s*/;
const VARIANT_DEF = /^(?:old |archaic |erhua |Japanese |Taiwan )?variant of (.*)$/i;
// Counting words
const CL_DEF = /^CL:(.+)$/i;
const parseMeaning = (item: WordEntryItem): Meaning => {
	// The Unicode source often contains a single definition containing multiple words
	// So we use a conservative heuristic here to split these on a best effort basis.
	// The regex must be so conservative, so that definitions like `to receive, as communications` don't get split
	const items = (item.definitions ?? []).flatMap((def) =>
		SIMPLE_ENUMERATION.test(def) ? def.trim().split(DEFINITION_COMMA_SPLIT) : [def]
	);

	const variantOf: string[] = [];
	const countingWords: string[] = [];
	const english: string[] = [];

	items.forEach((it) => {
		const cl_match = it.match(CL_DEF);
		if (cl_match !== null) {
			const words = cl_match[1].split(',').map(parseCEDICTReference);
			countingWords.push(...words);
			return;
		}

		const reference = it.match(VARIANT_DEF);
		if (reference !== null) {
			variantOf.push(parseCEDICTReference(reference[1]));
			return;
		}

		english.push(it);
	});

	return {
		variantOf: nonEmpty([...new Set(variantOf)]),
		countingWords: nonEmpty([...new Set(countingWords)]),
		english: nonEmpty([...new Set(english)]),
		pinyin: item.pinyin?.replaceAll('​', ' ')
	};
};

const mergeMeanings = (lhs: Meaning, rhs: Meaning): Meaning => ({
	variantOf: merge(lhs.variantOf, rhs.variantOf),
	countingWords: merge(lhs.countingWords, rhs.countingWords),
	english: merge(lhs.english, rhs.english),
	pinyin: lhs.pinyin ?? rhs.pinyin,
	rankingFactor: lhs.rankingFactor ?? rhs.rankingFactor
});

const combineMeanings = (meanings: Meaning[]): Meaning[] => {
	const byPinyin: Map<string | undefined, Meaning> = new Map();
	meanings.forEach((def) => {
		const prev = byPinyin.get(def.pinyin);
		byPinyin.set(def.pinyin, prev === undefined ? def : mergeMeanings(prev, def));
	});
	return byPinyin.values().toArray();
};

const COMPONENT_PLACEHOLDER_CHAR = '◎';
const parseComponents = (rawComponents: Entry['components']): NonEmpty<string> | undefined =>
	nonEmpty([
		...new Set(
			rawComponents
				?.map((component) => component.character)
				.filter((char) => char !== COMPONENT_PLACEHOLDER_CHAR) ?? []
		)
	]);

// Marks relevant keys of meaning. If a meaning as no keys marked as relevant, it will be dropped to not pollute
// the dictionary.
const RelevantMeaningFields: Record<keyof Meaning, boolean> = {
	pinyin: false,
	rankingFactor: false,
	english: true,
	variantOf: true,
	countingWords: true
};
const isMeaningEmpty = (meaning: Meaning): boolean =>
	(Object.keys(meaning) as (keyof Meaning)[]).every(
		(key) => !RelevantMeaningFields[key] || meaning[key] === undefined
	);

// Pairs each fragment of the glyph data with its component description
const parseStrokeComponents = (
	components: CharacterComponent[] | undefined,
	fragments: number[][] | null | undefined
): NonEmpty<StrokeComponent> | undefined => {
	if (!components) return undefined;

	const pairedFragments =
		fragments && components.length >= 2 && fragments.length >= components.length
			? fragments
			: undefined;
	return nonEmpty(
		components.map((component, index) => ({
			character: component.character === COMPONENT_PLACEHOLDER_CHAR ? null : component.character,
			types: nonEmpty(component.type),
			hint: component.hint ?? undefined,
			strokes: pairedFragments?.[index],
			tags: nonEmpty(
				(
					[
						component.isOldPronunciation ? 'oldPronunciation' : null,
						component.isFromOriginalMeaning ? 'isFromOriginalMeaning' : null,
						component.isGlyphChanged ? 'componentModified' : null
					] as const
				).filter((it) => it !== null)
			)
		}))
	);
};

const parseStrokeData = (entry: Entry): StrokeData | undefined => {
	const regularImage = entry.images?.find(
		(img) => img.type === 'Regular' && img.data !== undefined
	);
	const [sourceStrokeData, sourceFragments] = entry.data
		? [entry.data, entry.fragments]
		: [regularImage?.data, regularImage?.fragments];
	return (
		sourceStrokeData && {
			strokes: sourceStrokeData.strokes,
			medians: sourceStrokeData.medians,
			components: parseStrokeComponents(entry.components, sourceFragments)
		}
	);
};

const parseChar = (entry: Entry): StrokedHanzi | null => {
	if (isNonHskVariant(entry) || isTraditionalOnly(entry)) {
		return null;
	}

	// FIXME (Also for parseWord): maybe try to estimate the bookCharCountPercent if we fallback to charCountPercent,
	// by scaling it by the average factor?
	const charFrequency =
		entry.statistics?.bookCharCountPercent ?? entry.statistics?.movieCharCountPercent;
	if (charFrequency === undefined) {
		return null;
	}

	const wordFrequency =
		entry.statistics?.bookWordCountPercent ??
		entry.statistics?.movieWordCountPercent ??
		charFrequency;

	const strokeData = parseStrokeData(entry);

	const components = parseComponents(entry.components);
	// Chars have no traditional / simplified information, that will be populated by `expandHanziWithWord`
	return {
		text: entry.char,
		components: nonEmpty([...new Set(components)]),
		wordFrequency,
		charFrequency,
		characterHint: entry?.hint ?? '',
		hskLevel: mapHSK(entry?.statistics?.hskLevel),
		strokeData
	};
};

const FREQUENCY_FALLBACK_HSK_LEVEL = 1;
/** Words that are not part of the frequency corpora, but are common enough to be kept with an estimated frequency. */
const isFrequencyFallbackCandidate = (entry: WordEntry): boolean =>
	entry.statistics?.hskLevel === FREQUENCY_FALLBACK_HSK_LEVEL && Array.from(entry.simp).length > 1;

/** Known words are typically 10^-2 to 10^-3 times as frequent as their rarest character. */
const FALLBACK_FREQUENCY_FACTOR = 1e-3;
const estimateWordFrequency = (
	text: string,
	charFrequencies: Map<string, number>
): number | undefined => {
	const frequencies = Array.from(text, (char) => charFrequencies.get(char));
	if (!frequencies.every((it) => it !== undefined)) {
		return undefined;
	}
	return Math.min(...frequencies) * FALLBACK_FREQUENCY_FACTOR;
};

const parseWord = (entry: WordEntry, wordFrequency: number): Word => {
	const preferredSource = 'cedict';
	let meanings = combineMeanings(
		entry.items.filter((it) => it.source === preferredSource).map((it) => parseMeaning(it))
	);
	if (meanings.every((def) => def.english === undefined)) {
		meanings = combineMeanings(entry.items.flatMap((it) => parseMeaning(it)));
	}

	return {
		text: entry.simp,
		traditional: entry.trad === entry.simp ? undefined : [entry.trad],
		meanings: nonEmpty(meanings),
		wordFrequency,
		hskLevel: mapHSK(entry.statistics?.hskLevel)
	};
};

const minIgnoringUndefined = (a: number | undefined, b: number | undefined): number | undefined =>
	a == undefined ? b : b == undefined ? a : Math.min(a, b);

const merge = <T>(
	lhs: NonEmpty<T> | undefined,
	rhs: NonEmpty<T> | undefined
): NonEmpty<T> | undefined =>
	lhs === undefined ? rhs : rhs === undefined ? lhs : nonEmpty([...new Set([...lhs, ...rhs])]);

// Sometimes words are duplicated and only differ in the traditional text.
// Their frequency statistics are the same, so the frequencies shouldn't be added.
const mergeWords = (lhs: Word, rhs: Word): Word => ({
	text: lhs.text,
	traditional: merge(lhs.traditional, rhs.traditional),
	meanings: nonEmpty(combineMeanings([...(lhs.meanings ?? []), ...(rhs.meanings ?? [])])),
	wordFrequency: Math.max(lhs.wordFrequency, rhs.wordFrequency),
	hskLevel: minIgnoringUndefined(lhs.hskLevel, rhs.hskLevel)
});

/**
 * Expands the hanzi character information with word definitions
 */
const expandHanziWithWord = (hanzi: StrokedHanzi, word: Word): StrokedHanzi => {
	return {
		...hanzi,
		traditional: merge(word.traditional, hanzi.traditional),
		meanings: nonEmpty(combineMeanings([...(word.meanings ?? []), ...(hanzi.meanings ?? [])])),
		wordFrequency: Math.max(hanzi.wordFrequency, word.wordFrequency)
	};
};

const cleanupEnglish = (english: NonEmpty<string>): NonEmpty<string> | undefined => {
	const set = new Set(english);
	// Removes duplicate verbs like ['walk', 'to walk']
	const deduplicated = english
		.values()
		.filter((it) => !set.has(`to ${it}`))
		.toArray();
	return nonEmpty(deduplicated);
};

/**
 * Sorts the most important meanings first
 */
const sortMeanings = (meanings: Meaning[]): Meaning[] => {
	const isProperNoun = (meaning: Meaning) =>
		meaning.pinyin !== undefined && meaning.pinyin !== meaning.pinyin.toLowerCase();
	const definitionCount = (meaning: Meaning) => meaning.english?.length ?? 0;

	return meanings.toSorted(
		(a, b) =>
			meaningRanking(b) - meaningRanking(a) ||
			Number(isProperNoun(a)) - Number(isProperNoun(b)) ||
			definitionCount(b) - definitionCount(a)
	);
};

const cleanupMeanings = <T extends Common>(
	entry: T,
	pinyinCounts: Map<string, number> | undefined
): T => {
	let meanings = entry.meanings?.map((meaning) => ({
		...meaning,
		variantOf: nonEmpty(
			meaning.variantOf?.filter((it) => it != entry.text && !entry.traditional?.includes(it)) ?? []
		),
		english: meaning.english ? cleanupEnglish(meaning.english) : undefined
	}));

	// removes useless meanings, but only if there is at least one useful meaning
	const hasMeaningWithEnglish = meanings?.find((meaning) => !isMeaningEmpty(meaning)) !== undefined;
	if (hasMeaningWithEnglish) {
		meanings = meanings?.filter((meaning) => !isMeaningEmpty(meaning));
	}

	const totalPinyinCount =
		meanings
			?.map((it) => (it.pinyin !== undefined ? pinyinCounts?.get(it.pinyin) : undefined))
			?.filter((it) => it !== undefined)
			?.reduce((acc, it) => acc + it, 0) ?? 0;
	if (totalPinyinCount > 0) {
		meanings?.forEach((meaning) => {
			// Rare variants without count just get 1 as a fallback, so that they are listed very low
			const count =
				(meaning.pinyin !== undefined
					? pinyinCounts?.get(meaning.pinyin.toLowerCase())
					: undefined) ?? 1;
			meaning.rankingFactor = count / totalPinyinCount;
		});
	}

	const sorted =
		meanings !== undefined && isNonEmpty(meanings) ? nonEmpty(sortMeanings(meanings)) : undefined;

	return {
		...entry,
		meanings: sorted
	};
};

const parseEntries = (entries: DictionaryEntry[]): StrokedDictEntry[] => {
	const chars: StrokedHanzi[] = [];
	const words: Map<string, Word> = new Map();
	const wordsWithoutFrequency: WordEntry[] = [];
	// char -> lowercase pinyin -> usage count
	const pinyinCounts: Map<string, Map<string, number>> = new Map();

	const addWord = (word: Word): void => {
		const existing = words.get(word.text);
		words.set(word.text, existing === undefined ? word : mergeWords(existing, word));
	};

	entries.forEach((entry) => {
		if ('char' in entry) {
			const hanzi = parseChar(entry);
			if (hanzi !== null) {
				chars.push(hanzi);
				if (entry.pinyinFrequencies !== undefined) {
					pinyinCounts.set(
						entry.char,
						new Map(entry.pinyinFrequencies.map((it) => [it.pinyin.toLowerCase(), it.count]))
					);
				}
			}
		} else {
			const wordFrequency =
				entry.statistics?.bookWordCountPercent ?? entry.statistics?.movieWordCountPercent;
			if (wordFrequency !== undefined) {
				addWord(parseWord(entry, wordFrequency));
			} else if (isFrequencyFallbackCandidate(entry)) {
				wordsWithoutFrequency.push(entry);
			}
		}
	});

	const charFrequencies = new Map(chars.map((it) => [it.text, it.charFrequency]));
	const wordsWithFrequency = new Set(words.keys());
	wordsWithoutFrequency
		.filter((entry) => !wordsWithFrequency.has(entry.simp))
		.forEach((entry) => {
			const wordFrequency = estimateWordFrequency(entry.simp, charFrequencies);
			if (wordFrequency !== undefined) {
				addWord(parseWord(entry, wordFrequency));
			}
		});

	const combinedChars = chars.map((hanzi) => {
		const hanziWord = words.get(hanzi.text);
		if (hanziWord === undefined) return hanzi;
		return expandHanziWithWord(hanzi, hanziWord);
	});

	const parsedEntries = [
		...combinedChars.map((it): StrokedDictEntry => ({
			type: 'hanzi',
			...cleanupMeanings(it, pinyinCounts.get(it.text))
		})),
		...words
			.values()
			.filter((it) => Array.from(it.text).length > 1)
			.map((it): StrokedDictEntry => ({
				type: 'word',
				...cleanupMeanings(it, undefined)
			}))
	];
	return parsedEntries.sort((a, b) => dictEntrySortFrequency(b) - dictEntrySortFrequency(a));
};

const parseComponent = (line: Entry): StrokedComponentMeta => {
	return {
		text: line.char,
		description: line.hint ?? line.gloss,
		strokeData: parseStrokeData(line)
	};
};

const readComponents = (
	parsedLines: DictionaryEntry[],
	entries: StrokedDictEntry[]
): StrokedComponentMeta[] => {
	const usedComponents = new Set(
		entries.flatMap((entry) => (entry.type === 'hanzi' ? (entry.components ?? []) : []))
	);
	const lookupKeys = new Set(
		entries.flatMap((entry) => [entry.text, ...(entry.traditional ?? [])])
	);

	return parsedLines
		.filter((line): line is Entry => 'char' in line)
		.filter((line) => usedComponents.has(line.char) && !lookupKeys.has(line.char))
		.map(parseComponent);
};

function parseLine(line: string, lineNumber: number): DictionaryEntry {
	try {
		return JSON.parse(line);
	} catch (e) {
		console.error(`length ${line.length}`);
		console.error(`head ${JSON.stringify(line.slice(0, 120))}`);
		console.error(`tail ${JSON.stringify(line.slice(-120))}`);
		throw new Error(`Unable to parse dictionary entry at line ${lineNumber}: ${e}`, { cause: e });
	}
}

export default async (
	dictionaryPath: string
): Promise<{ entries: StrokedDictEntry[]; components: StrokedComponentMeta[] }> => {
	const startTime = performance.now();
	console.log('Processing wiktionary dump');

	const parsedLines: DictionaryEntry[] = [];
	let lineNumber = 0;
	await readLines(dictionaryPath, (line) => {
		lineNumber += 1;
		if (!line) return;

		const entry = parseLine(line, lineNumber);
		parsedLines.push(entry);
	});
	const entries = parseEntries(parsedLines);
	const components = readComponents(parsedLines, entries);

	console.log(`Finished in ${(performance.now() - startTime) / 1000} s`);
	console.log(`${entries.length} entries`);

	return { entries, components };
};
