<script lang="ts">
	import { type ExampleSentence } from '#lib/dictionary/exampleSentence.ts';
	import ClickableHanziText from '#lib/components/ClickableHanziText.svelte';
	import type { DictEntry } from '#lib/dictionary/types.ts';
	import { SquarePlus as SquarePlusIcon } from '@lucide/svelte';
	import { resolve } from '$app/paths';
	import { getEmbeddedState } from '#lib/state/embeddedState.svelte.js';

	const { sentences, current }: { sentences: ExampleSentence[]; current: DictEntry | null } =
		$props();

	const isEmbedded = $derived(getEmbeddedState() === 'embedded');
	const gridClass = $derived(isEmbedded ? 'grid-cols-[1fr_1fr]' : 'grid-cols-[1fr_1fr_auto]');
</script>

<div class={[gridClass, 'grid gap-y-2']}>
	{#each sentences as sentence, index (index)}
		<span>
			<ClickableHanziText text={sentence.chinese} {current} />
		</span>
		<span>{sentence.english}</span>
		{#if !isEmbedded}
			<a
				class="hover:scale-125 motion-safe:transition-transform"
				href={resolve('/(app)/segmentation/[text]', { text: encodeURIComponent(sentence.chinese) })}
			>
				<SquarePlusIcon class="inline-block" />
			</a>
		{/if}
	{/each}
</div>
