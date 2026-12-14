<script lang="ts">
	import { type Component } from '#lib/dictionary/types.ts';
	import Hanzi from '#lib/components/Hanzi.svelte';
	import DictionarySection from '#lib/components/dictionary/DictionarySection.svelte';
	import SeparatedList from '#lib/components/SeparatedList.svelte';
	import DictionaryScaffold from '#lib/components/dictionary/DictionaryScaffold.svelte';
	import DictionaryLink from '#lib/components/DictionaryLink.svelte';
	import ClickableHanziText from '#lib/components/ClickableHanziText.svelte';

	const { entry }: { entry: Component } = $props();
</script>

<DictionaryScaffold>
	{#snippet header()}
		<Hanzi char={entry.text} />
	{/snippet}
	{#snippet body()}
		<DictionarySection title="Component">
			{entry.text}
		</DictionarySection>

		{#if entry.description !== undefined}
			<DictionarySection title="Glossary" fullWidth>
				<ClickableHanziText text={entry.description} current={entry} />
			</DictionarySection>
		{/if}

		{#if entry.characters.length > 0}
			<DictionarySection title="Characters">
				<SeparatedList items={entry.characters}>
					{#snippet item(component)}
						<span class="inline-flex items-center gap-1">
							<DictionaryLink text={component} current={null} />
						</span>
					{/snippet}
				</SeparatedList>
			</DictionarySection>
		{/if}
	{/snippet}
</DictionaryScaffold>
