<script lang="ts">
	import DictionaryLink from '#lib/components/DictionaryLink.svelte';
	import { type DictEntryOrComponent, dictEntryOrComponentEq } from '#lib/dictionary/types.ts';
	import { segmentText } from '#lib/dictionary/segmentation.ts';
	import { dictionary } from '#lib/state/dictionaryState.svelte.ts';
	import { splitByHanzi } from '#lib/dictionary/pinyin.ts';

	const { text, current }: { text: string; current: DictEntryOrComponent | null } = $props();

	const components = $derived(splitByHanzi(text));
</script>

{#each components as component, index (index)}
	{@const isHanzi = index % 2 === 1}
	{#if isHanzi}
		{@const componentEntry = dictionary().lookupEntryOrComponent(component)}
		{@const allowSingleToken =
			componentEntry === null ||
			current === null ||
			!dictEntryOrComponentEq(componentEntry, current)}
		{@const segments = segmentText(dictionary(), component, { allowSingleToken })}
		<span class="space-x-2">
			{#each segments as segment, segmentIndex (segmentIndex)}
				<DictionaryLink text={segment} {current} />
			{/each}
		</span>
	{:else}
		{component}
	{/if}
{/each}
