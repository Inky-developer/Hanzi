<script lang="ts">
	import SegmentationPanel from '#lib/components/SegmentationPanel.svelte';
	import type { PageProps } from './$types';
	import { getSegmentationTextState } from '#lib/state/segmentationTextState.svelte.ts';

	const { params }: PageProps = $props();

	$effect(() => {
		getSegmentationTextState().text = params.text;
	});
</script>

<SegmentationPanel />
