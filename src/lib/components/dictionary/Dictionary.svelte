<script lang="ts">
	import Search from '$lib/components/Search.svelte';
	import { dictionary } from '$lib/state/dictionaryState.svelte.js';
	import DictionaryPage from '$lib/components/dictionary/DictionaryPage.svelte';

	const { word }: { word: string } = $props();
	const entry = $derived(dictionary().lookup(word));
</script>

<div
	class="flex w-full flex-col overflow-hidden rounded-2xl bg-white/80 shadow-xl ring-1 shadow-black/5 ring-paper-200/80 backdrop-blur-sm md:min-h-120 md:flex-row dark:bg-white/5 dark:shadow-black/40 dark:ring-paper-800"
>
	<div
		class="flex min-h-0 w-72 shrink-0 flex-col border-r border-paper-200 contain-size not-md:hidden dark:border-paper-800"
	>
		<Search selected={entry} />
	</div>

	<div class="flex min-h-0 flex-1 flex-col">
		<DictionaryPage {word} />
	</div>
</div>
