import { createContext } from 'svelte';

export class SegmentationTextState {
	text = $state('');
}

export const [getSegmentationTextState, setSegmentationTextState] =
	createContext<SegmentationTextState>();
