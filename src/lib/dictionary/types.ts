import type { NonEmpty } from '$lib/utils/types';
import type { ExampleSentence } from '$lib/dictionary/exampleSentence';

export type DictEntry = StoredDictEntry & { rank: number };

export type StoredDictEntry = ({ type: 'word' } & Word) | ({ type: 'hanzi' } & Hanzi);

export const dictEntryEq = (lhs: StoredDictEntry, rhs: StoredDictEntry): boolean =>
	lhs.type === rhs.type && lhs.text === rhs.text;

export const dictEntrySortFrequency = (entry: StoredDictEntry) =>
	entry.type === 'hanzi' ? entry.charFrequency : entry.wordFrequency;

export type Meaning = {
	pinyin?: string;
	// Usually the relative frequency of this meaning.
	// If no pinyin frequency data are available this is 1 for every meaning of the entry.
	// Range [0, 1], should be treated as 1 if undefined
	rankingFactor?: number;
	english?: NonEmpty<string>;
	variantOf?: NonEmpty<string>;
	countingWords?: NonEmpty<string>;
};

export const meaningRanking = (meaning: Meaning): number =>
	meaning.rankingFactor === undefined ? 1 : meaning.rankingFactor;

export type Common = {
	text: string;
	// Simplified variants always take precedence in this app.
	// `traditional` only contains traditional variants that are different to the simplified text.
	traditional?: NonEmpty<string>;
	meanings?: NonEmpty<Meaning>;
	/**
	 * Share of all characters (for hanzi) or all words (for words) in the book corpus.
	 * Raw counts are not used, since the word corpus is much larger than the character corpus.
	 */
	wordFrequency: number;
	hskLevel?: number;
	exampleSentences?: NonEmpty<ExampleSentence>;
};

export type Word = Common;

/**
 * Stroke graphics in the makeMeAHanzi format: https://github.com/skishore/makemeahanzi/tree/master#graphicstxt-keys.
 * The strokes are svg instructions for drawing the character and the medians are a list of points per stroke that is
 * used for animation the character.
 */
export type StrokeData = {
	strokes: string[];
	medians: [number, number][][];
};

export type KeyedStrokeData = StrokeData & { char: string };

export type Hanzi = Common & {
	charFrequency: number;
	characterHint: string;
	// The components this character is made out of
	components?: NonEmpty<string>;
};

export type Component = {
	text: string;
	characters: string[];
};
