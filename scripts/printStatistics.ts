/// Collects some statistics, requires preprocess.ts to have been run

import { readFileSync } from 'fs';
import type { StoredDictEntry } from '$lib/dictionary/types';

const data: StoredDictEntry[] = JSON.parse(readFileSync('./static/generated/data.json', 'utf8'));

console.log(`Dataset size: ${data.length}`);

const characters = data.filter((it) => it.type === 'hanzi');
console.log(
	`hanzi: ${characters.length} / ${Math.round((characters.length / data.length) * 10000) / 100}%`
);
