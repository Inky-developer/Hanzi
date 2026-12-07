import type { ResolvedPathname } from '$app/types';
import { resolve } from '$app/paths';

export const EMBEDDED_STATES = {
	normal: (word: string) => resolve('/(app)/dict/[word]', { word }),
	embedded: (word: string) => resolve('/(api)/api/embedd/[word]', { word })
} as const;

let entryURLState: keyof typeof EMBEDDED_STATES = $state.raw('normal');

export const getEmbeddedState = (): keyof typeof EMBEDDED_STATES => entryURLState;
export const getEntryURL = (word: string): ResolvedPathname => EMBEDDED_STATES[entryURLState](word);

export const setEmbeddedState = (state: keyof typeof EMBEDDED_STATES) => (entryURLState = state);
