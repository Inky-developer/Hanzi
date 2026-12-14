import { describe, test } from 'vitest';
import { segmentText as _segmentText } from '#lib/dictionary/segmentation.ts';
import { loadDictionary } from '#lib/dictionary/loadDictionary.ts';

// https://vitest.dev/guide/benchmarking#module-runner-overhead
const segmentText = _segmentText;

describe('segmentation', async () => {
	const dictionary = await loadDictionary(fetch);

	test('benchmarks', async ({ bench }) => {
		await bench('simple', () => {
			segmentText(dictionary, '研究生命起源');
		}).run();

		await bench('long', () => {
			segmentText(
				dictionary,
				'我们在大学里研究生命起源的问题已经有很多年了。虽然这个领域的发展非常迅速，但是还有许多问题没有得到解决。' +
					'科学家们认为，地球上最早的生物可能出现在海洋深处的热泉附近。为了证明这个假设，研究人员需要收集大量的数据，' +
					'并且和世界各地的实验室进行合作。中华人民共和国的许多年轻学者也积极参与了这项工作。'
			);
		}).run();
	});
});
