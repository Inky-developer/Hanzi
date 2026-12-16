import { describe, expect, test } from 'vitest';
import { segmentText } from '#lib/dictionary/segmentation.ts';
import { loadDictionary } from '#lib/dictionary/loadDictionary.ts';

describe('segmentation', async () => {
	const dictionary = await loadDictionary(fetch);

	// Just here to make sure that the maximum dictionary length does not grow much,
	// because it is a constant factor in the segmentation
	test('maximum dictionary entry length', () => {
		const maxLength = Math.max(...dictionary.entries.map((it) => Array.from(it.text).length));

		expect(maxLength).toMatchInlineSnapshot(`15`);
	});

	test('passes smoke tests', () => {
		expect(segmentText(dictionary, '研究生命起源')).toMatchInlineSnapshot(`
			[
			  "研究",
			  "生命",
			  "起源",
			]
		`);

		expect(segmentText(dictionary, '结婚的和尚未结婚的')).toMatchInlineSnapshot(`
			[
			  "结婚",
			  "的",
			  "和",
			  "尚未",
			  "结婚",
			  "的",
			]
		`);

		expect(
			segmentText(
				dictionary,
				'我们在大学里研究生命起源的问题已经有很多年了。虽然这个领域的发展非常迅速，但是还有许多问题没有得到解决。' +
					'科学家们认为，地球上最早的生物可能出现在海洋深处的热泉附近。为了证明这个假设，研究人员需要收集大量的数据，' +
					'并且和世界各地的实验室进行合作。中华人民共和国的许多年轻学者也积极参与了这项工作。'
			)
		).toMatchInlineSnapshot(`
			[
			  "我们",
			  "在",
			  "大学",
			  "里",
			  "研究",
			  "生命",
			  "起源",
			  "的",
			  "问题",
			  "已经",
			  "有",
			  "很",
			  "多",
			  "年",
			  "了",
			  "。",
			  "虽然",
			  "这个",
			  "领域",
			  "的",
			  "发展",
			  "非常",
			  "迅速",
			  "，",
			  "但是",
			  "还有",
			  "许多",
			  "问题",
			  "没有",
			  "得到",
			  "解决",
			  "。",
			  "科学家",
			  "们",
			  "认为",
			  "，",
			  "地球",
			  "上",
			  "最",
			  "早",
			  "的",
			  "生物",
			  "可能",
			  "出现",
			  "在",
			  "海洋",
			  "深处",
			  "的",
			  "热",
			  "泉",
			  "附近",
			  "。",
			  "为了",
			  "证明",
			  "这个",
			  "假设",
			  "，",
			  "研究",
			  "人员",
			  "需要",
			  "收集",
			  "大量",
			  "的",
			  "数据",
			  "，",
			  "并且",
			  "和",
			  "世界",
			  "各地",
			  "的",
			  "实验室",
			  "进行",
			  "合作",
			  "。",
			  "中华人民共和国",
			  "的",
			  "许多",
			  "年轻",
			  "学者",
			  "也",
			  "积极",
			  "参与",
			  "了",
			  "这",
			  "项",
			  "工作",
			  "。",
			]
		`);
	});

	test('handles whitespace', () => {
		expect(segmentText(dictionary, '我\n你')).toMatchInlineSnapshot(`
			[
			  "我",
			  "
			",
			  "你",
			]
		`);
	});

	test('handles disallow single token', () => {
		expect(segmentText(dictionary, '怎么样')).toMatchInlineSnapshot(`
			[
			  "怎么样",
			]
		`);
		expect(segmentText(dictionary, '怎么样', { allowSingleToken: false })).toMatchInlineSnapshot(`
			[
			  "怎么",
			  "样",
			]
		`);
	});

	test('handles short inputs', () => {
		expect(segmentText(dictionary, '')).toEqual([]);
		expect(segmentText(dictionary, 'a')).toEqual(['a']);
	});

	test('handles non-hanzi', () => {
		expect(segmentText(dictionary, '一二三四五lorem ipsum六七八九十')).toMatchInlineSnapshot(`
			[
			  "一二",
			  "三",
			  "四",
			  "五",
			  "lorem ipsum",
			  "六",
			  "七",
			  "八",
			  "九十",
			]
		`);
	});
});
