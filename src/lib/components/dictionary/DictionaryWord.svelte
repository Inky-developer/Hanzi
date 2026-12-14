<script lang="ts">
	import { type DictEntry } from '#lib/dictionary/types.ts';
	import { loadCharStrokes } from '#lib/dictionary/loadDictionary.ts';
	import CharacterComponents from '#lib/components/dictionary/CharacterComponents.svelte';
	import Hanzi from '#lib/components/Hanzi.svelte';
	import DictionarySection from '#lib/components/dictionary/DictionarySection.svelte';
	import ClickableHanziText from '#lib/components/ClickableHanziText.svelte';
	import SeparatedList from '#lib/components/SeparatedList.svelte';
	import Speaker from '#lib/components/Speaker.svelte';
	import ExampleSentences from '#lib/components/ExampleSentences.svelte';
	import DictionaryScaffold from '#lib/components/dictionary/DictionaryScaffold.svelte';
	import { dictionary } from '#lib/state/dictionaryState.svelte.js';
	import DictionaryLink from '#lib/components/DictionaryLink.svelte';
	import type { NonEmpty } from '#lib/utils/types.ts';
	import ExpandableList from '#lib/components/ExpandableList.svelte';

	const { entry }: { entry: DictEntry } = $props();

	const hanzis = $derived(Array.from(entry.text));
	const component = $derived(dictionary().lookupComponent(entry.text));
	const words = $derived(dictionary().getWordsContaining(entry));

	const strokeData = $derived(
		entry.type === 'hanzi' && entry.components ? loadCharStrokes(entry.text) : undefined
	);
</script>

{#snippet labeledHanziList(label: string, items: string[])}
	<div class="flex flex-wrap items-baseline gap-x-1.5">
		<span class="font-sans text-xs text-paper-500 dark:text-paper-400">{label}</span>
		<SeparatedList {items}>
			{#snippet item(text)}
				<ClickableHanziText {text} current={entry} />
			{/snippet}
		</SeparatedList>
	</div>
{/snippet}

<DictionaryScaffold>
	{#snippet header()}
		<div class="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1">
			{#each hanzis as hanzi, index (`${entry.text}\0${index}`)}
				<Hanzi char={hanzi} />
			{/each}
		</div>
	{/snippet}

	{#snippet body()}
		<DictionarySection title="Simplified">
			<span class="flex flex-row items-center gap-1">
				<ClickableHanziText text={entry.text} current={entry} />
				<Speaker text={entry.text} class="pl-2" />
			</span>
		</DictionarySection>

		{#if entry.traditional}
			<DictionarySection title="Traditional">
				<SeparatedList items={entry.traditional}>
					{#snippet item(traditional)}
						<span class="inline-flex items-center gap-1">
							<ClickableHanziText text={traditional} current={entry} />
						</span>
					{/snippet}
				</SeparatedList>
			</DictionarySection>
		{/if}

		{#if entry.hskLevel !== undefined}
			<DictionarySection title="HSK level">
				{entry.hskLevel}
			</DictionarySection>
		{/if}

		<DictionarySection title="Rank">
			#{entry.rank}
		</DictionarySection>

		{#if entry.meanings}
			<DictionarySection title="Meanings" fullWidth>
				<ol class="flex flex-col gap-3">
					{#each entry.meanings as meaning, index (index)}
						<li class="flex flex-col gap-0.5">
							{#if meaning.pinyin !== null}
								<span
									class="font-sans text-sm font-medium tracking-wide text-paper-900 dark:text-paper-100"
								>
									{meaning.pinyin}
								</span>
							{/if}
							{#if meaning.english}
								<SeparatedList items={meaning.english} lang="en" class="italic">
									{#snippet item(english)}
										<ClickableHanziText text={english} current={entry} />
									{/snippet}
								</SeparatedList>
							{/if}
							{#if meaning.variantOf}
								{@render labeledHanziList('Variant of', meaning.variantOf)}
							{/if}
							{#if meaning.countingWords}
								{@const label =
									meaning.countingWords.length === 1 ? 'Counting word' : 'Counting words'}
								{@render labeledHanziList(label, meaning.countingWords)}
							{/if}
						</li>
					{/each}
				</ol>
			</DictionarySection>
		{/if}

		{#if entry.type === 'hanzi' && entry.characterHint.length > 0}
			<DictionarySection title="Glossary" fullWidth>
				<ClickableHanziText text={entry.characterHint} current={entry} />
			</DictionarySection>
		{/if}

		{#snippet fallbackComponents(components: NonEmpty<string>)}
			<DictionarySection title="Components">
				<SeparatedList items={components}>
					{#snippet item(component)}
						<span class="inline-flex items-center gap-1">
							<DictionaryLink text={component} current={entry} />
						</span>
					{/snippet}
				</SeparatedList>
			</DictionarySection>
		{/snippet}

		{#await strokeData then loadedStrokes}
			{#if loadedStrokes?.components}
				<DictionarySection title="Components" fullWidth>
					<CharacterComponents components={loadedStrokes.components} current={entry} />
				</DictionarySection>
			{:else if 'components' in entry && entry.components}
				{@render fallbackComponents(entry.components)}
			{/if}
		{:catch}
			{#if 'components' in entry && entry.components}
				{@render fallbackComponents(entry.components)}
			{/if}
		{/await}

		{#if entry.exampleSentences}
			<DictionarySection title="Example sentences" fullWidth>
				<ExampleSentences sentences={entry.exampleSentences} current={entry} />
			</DictionarySection>
		{/if}

		{#if component}
			<DictionarySection title="Used in">
				<ExpandableList items={component.characters} key="components">
					{#snippet item(character)}
						<span class="inline-flex items-center gap-1">
							<DictionaryLink text={character} current={null} />
						</span>
					{/snippet}
				</ExpandableList>
			</DictionarySection>
		{/if}

		{#if words.length > 0}
			<DictionarySection title="Words">
				<ExpandableList items={words} key="words">
					{#snippet item(word)}
						<span class="inline-flex items-center gap-1">
							<DictionaryLink text={word.text} current={entry} />
						</span>
					{/snippet}
				</ExpandableList>
			</DictionarySection>
		{/if}
	{/snippet}
</DictionaryScaffold>
