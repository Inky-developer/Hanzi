<script lang="ts" generics="T">
	import type { ComponentProps } from 'svelte';
	import SeparatedList from '#lib/components/SeparatedList.svelte';

	type Props = ComponentProps<SeparatedList<T>>;

	const MAX_ITEMS = 5;

	const { items, ...rest }: Props = $props();
	// Collapses again whenever a different list is passed in, e.g. after navigating to another entry.
	let expanded = $derived.by(() => {
		void items;
		return false;
	});
	const renderedItems = $derived(expanded ? items : items.slice(0, MAX_ITEMS));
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
