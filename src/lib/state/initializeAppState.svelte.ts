import type { Dictionary } from '#lib/dictionary/dictionary.ts';
import { SearchState, setSearchState } from '#lib/state/searchState.svelte.ts';
import { setDictionary } from '#lib/state/dictionaryState.svelte.ts';
import { EMBEDDED_STATES, setEmbeddedState } from '#lib/state/embeddedState.svelte.js';
import {
	SegmentationTextState,
	setSegmentationTextState
} from '#lib/state/segmentationTextState.svelte.ts';

/**
 * Sets up the context shared by all pages of the app.
 * Must be called during initialization of a top-level layout component.
 */
export default (
	getDictionary: () => Promise<Dictionary> | null,
	embeddedState: keyof typeof EMBEDDED_STATES
) => {
	setEmbeddedState(embeddedState);
	setSearchState(new SearchState());
	setSegmentationTextState(new SegmentationTextState());
	$effect(() => {
		getDictionary()?.then((it) => {
			setDictionary(it);
			window.requestIdleCallback(() => {
				it.buildCaches();
			});
		});
	});
};
