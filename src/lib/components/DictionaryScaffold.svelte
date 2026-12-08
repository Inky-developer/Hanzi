<script lang="ts">
	import type { Snippet } from 'svelte';

	const { header, body }: { header: Snippet; body: Snippet } = $props();
</script>

<article class="flex min-h-0 flex-col">
	<header class="border-b border-paper-100 px-6 py-4 dark:border-paper-800">
		{@render header()}
	</header>

	<div
		class="scroll-thin flex min-h-0 flex-1 flex-row flex-wrap justify-between gap-5 overflow-y-auto px-6 py-4"
	>
		{@render body()}
	</div>
</article>
