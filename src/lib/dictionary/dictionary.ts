import {
	type StoredDictEntry,
	dictEntrySortFrequency,
	meaningRanking,
	type DictEntry,
	type Component,
	type StoredData,
	type ComponentMeta,
	type DictEntryOrComponent
} from '#lib/dictionary/types.ts';
import { isAllHanzi, removeToneMarks } from '#lib/dictionary/pinyin.ts';

type IndexEntry = { index: number; rankingFactor: number };
type Index = {
	text: string;
	items: IndexEntry[];
};

export class Dictionary {
	constructor(
		// entries, sorted descending by frequency
		readonly entries: StoredDictEntry[],
		private readonly _storedComponents: ComponentMeta[],
		private _components: Map<string, Component> | null,
		private _maxEntryLength: number | null,
		// Index chinese -> index
		private readonly wordIndex: Map<string, number>,
		// Index pinyin -> index
		private pinyinIndex: Index[] | null,
		// Index meaning -> index
		private englishIndex: Index[] | null
	) {}

	static fromStorage(data: StoredData): Dictionary {
		const buildWordIndex = (entries: StoredDictEntry[]): Map<string, number> => {
			// Simplified text has precedence over traditional text
			const index: Map<string, number> = new Map();
			const insertIfMissing = (key: string, i: number) => {
				if (!index.has(key)) index.set(key, i);
			};
			entries.forEach((entry, i) => insertIfMissing(entry.text, i));
			entries.forEach((entry, i) => entry.traditional?.forEach((trad) => insertIfMissing(trad, i)));
			return index;
		};
		return new Dictionary(
			data.entries,
			data.components,
			null,
			null,
			buildWordIndex(data.entries),
			null,
			null
		);
	}

	private buildIndex = (
		getKeys: (entry: StoredDictEntry) => { rankingFactor: number; key: string }[]
	): Index[] => {
		const groups = new Map<string, IndexEntry[]>();
		this.entries.forEach((entry, index) => {
			const keys = getKeys(entry);
			keys.forEach(({ rankingFactor, key }) => {
				if (!groups.has(key)) {
					groups.set(key, []);
				}
				groups.get(key)!.push({ rankingFactor, index });
			});
		});

		return Array.from(groups, ([text, items]) => ({
			text,
			items
		}));
	};

	private buildPinyinIndex = (): Index[] =>
		this.buildIndex(
			(entry) =>
				entry.meanings
					?.map((meaning) =>
						meaning.pinyin !== undefined
							? {
									key: normalizePinyinSearch(meaning.pinyin),
									rankingFactor: meaningRanking(meaning)
								}
							: null
					)
					.filter((pinyin) => pinyin !== null) ?? []
		);
	private buildEnglishIndex = (): Index[] =>
		this.buildIndex((entry) => [
			...new Set(
				entry.meanings?.flatMap(
					(meaning) =>
						meaning.english?.map((it) => ({ key: normalizeEnglishSearch(it), rankingFactor: 1 })) ??
						[]
				) ?? []
			)
		]);

	private getPinyinIndex = (): Index[] => (this.pinyinIndex ??= this.buildPinyinIndex());
	private getEnglishIndex = (): Index[] => (this.englishIndex ??= this.buildEnglishIndex());

	private buildComponentIndex = (): Map<string, Component> => {
		const components: Map<string, Component> = new Map(
			this._storedComponents.map((component) => [
				component.text,
				{ ...component, characters: [], type: 'component' }
			])
		);
		this.entries.forEach((entry) => {
			if ('components' in entry && entry.components) {
				entry.components.forEach((component) => {
					const existing = components.get(component) ?? {
						text: component,
						characters: [],
						type: 'component'
					};
					existing.characters.push(entry.text);
					components.set(component, existing);
				});
			}
		});
		return components;
	};
	private getComponents = (): Map<string, Component> =>
		(this._components ??= this.buildComponentIndex());
	maxEntryLength = (): number =>
		(this._maxEntryLength ??= Math.max(...this.entries.map((it) => Array.from(it.text).length)));

	buildCaches = (): void => {
		this.getPinyinIndex();
		this.getEnglishIndex();
		this.buildComponentIndex();
	};

	lookup(word: string): DictEntry | null {
		const index = this.wordIndex.get(word);
		if (index === undefined) {
			return null;
		}
		return { ...this.entries[index], rank: index + 1 };
	}

	lookupComponent(component: string): Component | null {
		return this.getComponents().get(component) ?? null;
	}

	lookupEntryOrComponent(text: string): DictEntryOrComponent | null {
		return this.lookup(text) ?? this.lookupComponent(text);
	}

	// FIXME: Could be binary searched (requires sorting the index once)
	private searchIndex(query: string, index: Index[]): DictEntry[] {
		const matches = index.filter(({ text }) => textMatchLength(query, text) == query.length);

		const rankingFactors: Map<number, number> = new Map();
		matches.forEach((entry) => {
			entry.items.forEach(({ index, rankingFactor }) => {
				const prevFactor = rankingFactors.get(index);
				// Can happen that an entry has multiple pinyins that both match the query.
				// In that case just use the higher factor of the two.
				rankingFactors.set(
					index,
					prevFactor !== undefined ? Math.max(rankingFactor, prevFactor) : rankingFactor
				);
			});
		});

		const perfectMatches: Set<number> = new Set();
		matches.forEach((match) => {
			if (match.text.length === query.length) {
				match.items.forEach((item) => perfectMatches.add(item.index));
			}
		});

		// Multiplies the total entry frequency by the relative frequency of the matched meaning
		const adjustedFrequency = (index: number): number => {
			const entry = this.entries[index];
			const sortFrequency = dictEntrySortFrequency(entry);
			return sortFrequency * (rankingFactors.get(index) ?? 1);
		};

		const indexes = new Set(matches.flatMap((it) => it.items.map((item) => item.index)));
		return [...indexes]
			.sort(
				(a, b) =>
					Number(perfectMatches.has(b)) - Number(perfectMatches.has(a)) ||
					adjustedFrequency(b) - adjustedFrequency(a)
			)
			.map((index) => ({ ...this.entries[index], rank: index + 1 }));
	}

	searchPinyin(query: string): DictEntry[] {
		if (isAllHanzi(query)) return this.searchHanzi(query);

		const needle = normalizePinyinSearch(query);
		return this.searchIndex(needle, this.getPinyinIndex());
	}

	searchEnglish(query: string): DictEntry[] {
		if (isAllHanzi(query)) return this.searchHanzi(query);

		const needle = normalizeEnglishSearch(query);
		return this.searchIndex(needle, this.getEnglishIndex());
	}

	searchHanzi(query: string): DictEntry[] {
		const needle = query.trim();
		const matches: DictEntry[] = [];
		this.entries.forEach((item, index) => {
			const texts = [item.text, ...(item.traditional ?? [])];
			for (const text of texts) {
				if (textMatchLength(needle, text) === needle.length) {
					matches.push({ ...item, rank: index + 1 });
					break;
				}
			}
		});
		return matches;
	}

	getWordsContaining(query: DictEntry): DictEntry[] {
		const result: DictEntry[] = [];
		this.entries.forEach((item, index) => {
			if (item.text.includes(query.text) && item.text !== query.text) {
				result.push({ ...item, rank: index + 1 });
			}
		});
		return result;
	}
}

export const EMPTY_DICTIONARY = Dictionary.fromStorage({ entries: [], components: [] });

export const normalizePinyinSearch = (pinyin: string): string =>
	removeToneMarks(pinyin.replaceAll(/\s/g, '')).toLowerCase();

export const normalizeEnglishSearch = (search: string): string => search.trim().toLowerCase();

export const textMatchLength = (query: string, text: string): number => {
	for (let i = 0; i < query.length; i++) {
		if (i >= text.length || text.charCodeAt(i) !== query.charCodeAt(i)) return i;
	}
	return query.length;
};
