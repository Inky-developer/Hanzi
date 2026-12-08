<script lang="ts">
	import { type Component } from '$lib/dictionary/types';
	import Hanzi from '$lib/components/Hanzi.svelte';
	import DictionarySection from '$lib/components/dictionary/DictionarySection.svelte';
	import ClickableHanziText from '$lib/components/ClickableHanziText.svelte';
	import SeparatedList from '$lib/components/SeparatedList.svelte';
	import DictionaryScaffold from '$lib/components/dictionary/DictionaryScaffold.svelte';

	const { entry }: { entry: Component } = $props();
</script>

<DictionaryScaffold>
	{#snippet header()}
		<Hanzi char={entry.text} />
	{/snippet}
	{#snippet body()}
		{#if entry.characters.length > 0}
			<DictionarySection title="Characters">
				<SeparatedList items={entry.characters}>
					{#snippet item(component)}
						<span class="inline-flex items-center gap-1">
							<ClickableHanziText text={component} current={null} />
						</span>
					{/snippet}
				</SeparatedList>
			</DictionarySection>
		{/if}
	{/snippet}
</DictionaryScaffold>
