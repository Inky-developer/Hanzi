<script lang="ts" generics="T">
	import { type ComponentProps, untrack } from 'svelte';
	import SeparatedList from '#lib/components/SeparatedList.svelte';
	import { snapshot } from '$app/navigation';

	type Props = ComponentProps<SeparatedList<T>> & { key: 'words' | 'components' };

	const MAX_ITEMS = 5;

	// The key is used for serializing and deserializing for each unique list
	const { items, key, ...rest }: Props = $props();
	let expanded = $state(false);
	const renderedItems = $derived(expanded ? items : items.slice(0, MAX_ITEMS));

	snapshot({
		id: untrack(() => key),
		capture: () => expanded,
		restore: (stored) => (expanded = stored),
		reset: () => (expanded = false)
	});
</script>

<SeparatedList items={renderedItems} {...rest} />
{#if !expanded && items.length > MAX_ITEMS}
	<button
		onclick={() => (expanded = true)}
		class="inline-flex cursor-pointer text-ink-600 hover:underline dark:text-ink-300"
	>
		{items.length - MAX_ITEMS} more...
	</button>
{/if}
