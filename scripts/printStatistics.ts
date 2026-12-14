/// Collects some statistics, requires preprocess.ts to have been run

import { readFileSync } from 'fs';
import type { StoredData } from '#lib/dictionary/types.ts';

const data: StoredData = JSON.parse(readFileSync('./static/generated/data.json', 'utf8'));

console.log(
	`Dataset size: ${data.entries.length} entries and ${data.components.length} components`
);

const characters = data.entries.filter((it) => it.type === 'hanzi');
console.log(
	`hanzi: ${characters.length} / ${Math.round((characters.length / data.entries.length) * 10000) / 100}%`
);
