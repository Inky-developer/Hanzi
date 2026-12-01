<script lang="ts">
	import { loadExampleSentences } from '$lib/dictionary/loadDictionary';
	import { filterByWord } from '$lib/dictionary/exampleSentence';
	import ClickableHanziText from '$lib/components/ClickableHanziText.svelte';

	const { text }: { text: string } = $props();

	const exampleSentences = loadExampleSentences(fetch);
</script>

{#await exampleSentences}
	Loading example sentences..
{:then loadedSentences}
	{@const sentences = filterByWord(loadedSentences, text)}
	<div class="grid grid-cols-2">
		{#each sentences as sentence, index (index)}
			<span><ClickableHanziText text={sentence.chinese} current={null} /></span>
			<span>{sentence.english}</span>
		{/each}
	</div>
{/await}
