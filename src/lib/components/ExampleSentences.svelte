<script lang="ts">
	import { type ExampleSentence } from '$lib/dictionary/exampleSentence';
	import ClickableHanziText from '$lib/components/ClickableHanziText.svelte';
	import type { DictEntry } from '$lib/dictionary/types';

	const { sentences, current }: { sentences: ExampleSentence[]; current: DictEntry | null } =
		$props();
</script>

<div class="grid grid-cols-2 gap-y-2">
	{#each sentences as sentence, index (index)}
		<span class="text-xl"><ClickableHanziText text={sentence.chinese} {current} /></span>
		<span>{sentence.english}</span>
	{/each}
</div>
