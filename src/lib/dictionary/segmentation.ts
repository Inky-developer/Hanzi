import { type Dictionary } from '#lib/dictionary/dictionary.ts';
import type { StoredDictEntry } from '#lib/dictionary/types.ts';
import { splitByHanzi } from '#lib/dictionary/pinyin.ts';

type Edge = { successorIndex: number; cost: number };

type SegmentationGraph = {
	nodes: string[];
	edges: Edge[][];
};

type WordCandidate = {
	candidate: StoredDictEntry | null;
	length: number;
};
const findWordCandidates = (
	dictionary: Dictionary,
	chars: string[],
	start: number
): WordCandidate[] => {
	const candidates: WordCandidate[] = [];
	const maxCandidateLength = Math.min(dictionary.maxEntryLength(), chars.length - start);
	let candidate = '';
	for (let i = 0; i < maxCandidateLength; i++) {
		candidate += chars[start + i];
		const entry = dictionary.lookup(candidate);
		if (i == 0 || entry != null) {
			candidates.push({ candidate: entry, length: i + 1 });
		}
	}
	return candidates;
};

const buildSegmentationGraph = (dictionary: Dictionary, text: string): SegmentationGraph => {
	const nodes = Array.from(text);
	const edges: Edge[][] = Array.from({ length: nodes.length + 1 }, () => []);

	nodes.forEach((_, index) => {
		// TODO: Also include traditional characters
		const candidates = findWordCandidates(dictionary, nodes, index);
		candidates.forEach(({ candidate, length }) => {
			// The fallback is arbitrary. Any small value that works inside a log should be fine.
			const cost = Math.log(candidate?.wordFrequency ?? 1e-15);
			const successorIndex = index + length;
			edges[index].push({ successorIndex, cost });
		});
	});

	// End node, not included in the final output
	nodes.push('\0');
	return { nodes, edges };
};

const arrayOf = (n: number, value: number) => Array.from({ length: n }, () => value);

// Dynamic programming approach of calculating the best path to the last node
const computeCosts = (graph: SegmentationGraph): number[][] => {
	const costs: number[][] = [];
	for (let i = 0; i < graph.nodes.length; i++) {
		costs.push(arrayOf(graph.nodes.length, -Infinity));
		// Computes the best cost of the current column,
		// i.e. the best probability of getting to the current char
		// The first char has cost 0, because it is always reachable without any steps (base case)
		const bestCostSoFar = i === 0 ? 0 : Math.max(...costs.map((row) => row[i]));

		graph.edges[i].forEach((edge) => {
			costs.at(-1)![edge.successorIndex] = bestCostSoFar + edge.cost;
		});
	}

	return costs;
};

const indexOfMax = (row: number[]): number => {
	let maxIndex = 0;
	let maxValue = -Infinity;
	row.forEach((value, index) => {
		if (value > maxValue) {
			maxValue = value;
			maxIndex = index;
		}
	});
	return maxIndex;
};

// Goes through the matrix and finds the path with the maximum probability
const findPath = (costs: number[][]): number[] => {
	const path: number[] = [];
	let currentIndex = costs.length - 1;
	while (currentIndex !== 0) {
		const bestPredecessor = indexOfMax(costs.map((row) => row[currentIndex]));
		path.push(currentIndex);
		currentIndex = bestPredecessor;
	}
	return path.reverse();
};

const pathToSegments = (chars: string[], path: number[]): string[] => {
	const result: string[] = [];
	let currentIndex = 0;
	path.forEach((endIndex) => {
		result.push(chars.slice(currentIndex, endIndex).join(''));
		currentIndex = endIndex;
	});
	return result;
};

export type SegmentationOptions = {
	/**
	 * 	Whether a text may be segmented as a single token, default true.
	 * 	Use case: force a dictionary entry to be segmented into its sub-words.
	 */
	allowSingleToken?: boolean;
};
const segmentHanzi = (
	dictionary: Dictionary,
	text: string,
	options?: SegmentationOptions
): string[] => {
	const { allowSingleToken = true } = options ?? {};

	const graph = buildSegmentationGraph(dictionary, text);

	if (!allowSingleToken && graph.nodes.length > 2) {
		// Removes the potential edge from the start to the end, forcing the text to be segmented into at least two segments
		graph.edges[0] = graph.edges[0].filter(
			(edge) => edge.successorIndex !== graph.nodes.length - 1
		);
	}

	const costs = computeCosts(graph);
	const path = findPath(costs);
	return pathToSegments(graph.nodes, path);
};

export const segmentText = (
	dictionary: Dictionary,
	text: string,
	options?: SegmentationOptions
): string[] => {
	const segments = splitByHanzi(text);
	return segments.flatMap((segment, index) => {
		const isHanzi = index % 2 === 1;
		return isHanzi
			? segmentHanzi(dictionary, segment, options)
			: segment.length > 0
				? [segment]
				: [];
	});
};
