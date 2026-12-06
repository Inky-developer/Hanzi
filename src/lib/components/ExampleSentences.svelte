<script lang="ts">
	import { type ExampleSentence } from '$lib/dictionary/exampleSentence';
	import ClickableHanziText from '$lib/components/ClickableHanziText.svelte';
	import type { DictEntry, StoredDictEntry } from '$lib/dictionary/types';
	import { SquarePlus as SquarePlusIcon } from '@lucide/svelte';
	import { resolve } from '$app/paths';

	const { sentences, current }: { sentences: ExampleSentence[]; current: DictEntry | null } =
		$props();
</script>

<div class="grid grid-cols-[1fr_1fr_auto] gap-y-2">
	{#each sentences as sentence, index (index)}
		<span>
			<ClickableHanziText text={sentence.chinese} {current} />
		</span>
		<span>{sentence.english}</span>
		<a
			class="hover:scale-125 motion-safe:transition-transform"
			href={resolve('/(app)/segmentation/[text]', { text: encodeURIComponent(sentence.chinese) })}
		>
			<SquarePlusIcon class="inline-block" />
		</a>
	{/each}
</div>
