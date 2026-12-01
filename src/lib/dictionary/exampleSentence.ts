export type ExampleSentence = {
	chinese: string;
	english: string;
};

const EXAMPLE_SENTENCES_PER_ENTRY = 5;
export const filterByWord = (sentences: ExampleSentence[], word: string): ExampleSentence[] => {
	const sorted = sentences
		.filter((sentence) => sentence.chinese.includes(word))
		.sort((a, b) => Array.from(a.chinese).length - Array.from(b.chinese).length);
	return sorted.slice(0, EXAMPLE_SENTENCES_PER_ENTRY);
};
