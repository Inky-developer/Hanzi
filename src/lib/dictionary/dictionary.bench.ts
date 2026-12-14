import { describe, test } from 'vitest';
import { readFileSync } from 'fs';
import type { StoredData } from '#lib/dictionary/types.ts';
import { Dictionary } from '#lib/dictionary/dictionary.ts';

describe('dictionary', async () => {
	const data: StoredData = JSON.parse(readFileSync('static/generated/data.json', 'utf-8'));

	test('benchmarks', async ({ bench }) => {
		await bench('initialize', () => {
			Dictionary.fromStorage(data);
		}).run();

		let dictionary = Dictionary.fromStorage(data);
		await bench(
			'initialize components',
			{
				beforeEach: () => {
					dictionary = Dictionary.fromStorage(data);
				}
			},
			() => {
				dictionary.lookupComponent('');
			}
		).run();
	});
});
