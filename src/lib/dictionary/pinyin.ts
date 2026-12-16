/** Converts e.g. "shì" to "shi" and "lǜ" to "lu". */
export const removeToneMarks = (pinyin: string): string =>
	pinyin
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase();

export const isAllHanzi = (text: string): boolean => /^\p{Script=Han}*$/u.test(text);

/**
 * Splits the text into chunks of hanzi and non-hanzi text.
 * The entries alternate between hanzi and non-hanzi, with the first item always being non-hanzi or ""
 */
export const splitByHanzi = (text: string): string[] => text.split(/(\p{Script=Han}+)/u);
