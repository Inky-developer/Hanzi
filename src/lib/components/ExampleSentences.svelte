<script lang="ts">
	import { type ExampleSentence } from '$lib/dictionary/exampleSentence';
	import ClickableHanziText from '$lib/components/ClickableHanziText.svelte';

	const { sentences }: { sentences: ExampleSentence[] } = $props();
</script>

<div class="grid grid-cols-2 gap-y-2">
	{#each sentences as sentence, index (index)}
		<span><ClickableHanziText text={sentence.chinese} current={null} /></span>
		<span>{sentence.english}</span>
	{/each}
</div>
