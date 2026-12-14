import type { NonEmpty } from '#lib/utils/types.ts';
import type { ExampleSentence } from '#lib/dictionary/exampleSentence.ts';

export type StoredData = {
	entries: StoredDictEntry[];
	components: ComponentMeta[];
};

export type DictEntryOrComponent = DictEntry | Component;

export const dictEntryOrComponentEq = (
	lhs: DictEntryOrComponent,
	rhs: DictEntryOrComponent
): boolean =>
	(lhs.type === 'component' && rhs.type === 'component' && componentEq(lhs, rhs)) ||
	(lhs.type !== 'component' && rhs.type !== 'component' && dictEntryEq(lhs, rhs));

export type DictEntry = StoredDictEntry & { rank: number };

export type StoredDictEntry = ({ type: 'word' } & Word) | ({ type: 'hanzi' } & Hanzi);

export const dictEntryEq = (lhs: DictEntry, rhs: DictEntry): boolean => lhs.rank === rhs.rank;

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

export type Hanzi = Common & {
	charFrequency: number;
	characterHint: string;
	// The components this character is made out of
	components?: NonEmpty<string>;
};

export type ComponentMeta = {
	text: string;
	description?: string;
};

export type Component = ComponentMeta & {
	type: 'component';
	characters: string[];
};

export const componentEq = (lhs: ComponentMeta, rhs: ComponentMeta): boolean =>
	lhs.text === rhs.text;

/** The role a component plays in a character */
export type ComponentType =
	| 'iconic'
	| 'meaning'
	| 'sound'
	| 'remnant'
	| 'distinguishing'
	| 'unknown'
	| 'simplified'
	| 'deleted';

/** Additional tags that can be applied to a component to further specify its origin */
export type ComponentTag = 'oldPronunciation' | 'componentModified' | 'isFromOriginalMeaning';

/**
 * A component of a character with an explanation of its role and the indices of the strokes that draw it.
 */
export type StrokeComponent = {
	character: string | null;
	types?: NonEmpty<ComponentType>;
	tags?: NonEmpty<ComponentTag>;
	hint?: string;
	// The indexes of the strokes in `StrokeData` that belong to this component
	strokes?: number[];
};

/**
 * Stroke graphics in the makeMeAHanzi format: https://github.com/skishore/makemeahanzi/tree/master#graphicstxt-keys.
 * The strokes are svg instructions for drawing the character and the medians are a list of points per stroke that is
 * used for animation the character.
 */
export type StrokeData = {
	strokes: string[];
	medians: [number, number][][];
	components?: NonEmpty<StrokeComponent>;
};

export type KeyedStrokeData = StrokeData & { char: string };
