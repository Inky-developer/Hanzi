<script lang="ts">
	import { dictionary } from '#lib/state/dictionaryState.svelte.js';
	import DictionaryWord from '#lib/components/dictionary/DictionaryWord.svelte';
	import { EMPTY_DICTIONARY } from '#lib/dictionary/dictionary.ts';
	import ClickableHanziText from '#lib/components/ClickableHanziText.svelte';
	import { asset } from '$app/paths';
	import DictionaryComponent from '#lib/components/dictionary/DictionaryComponent.svelte';

	const { word }: { word: string } = $props();
	const wordEntry = $derived(dictionary().lookup(word));
	const componentEntry = $derived(dictionary().lookupComponent(word));
</script>

{#if wordEntry !== null}
	<DictionaryWord entry={wordEntry} />
{:else if componentEntry !== null}
	<DictionaryComponent entry={componentEntry} />
{:else}
	<div class="grid flex-1 place-items-center px-6 py-14 text-paper-500 dark:text-paper-400">
		<div class="max-w-xs text-center">
			{#if dictionary() === EMPTY_DICTIONARY}
				<p class="animate-pulse">Loading...</p>
			{:else}
				<img src={asset('icon.svg')} alt="app icon" class="mx-auto mb-4 size-16" />

				<p class="font-serif text-lg text-paper-700 dark:text-paper-200">Not found</p>

				<p class="mt-1.5 text-sm">
					'<ClickableHanziText text={word} current={null} />' could not be found in the dictionary
				</p>
			{/if}
		</div>
	</div>
{/if}
