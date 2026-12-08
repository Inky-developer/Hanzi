<script lang="ts">
	import type { PageProps } from './$types';
	import DictionaryPage from '$lib/components/dictionary/DictionaryPage.svelte';

	const { params }: PageProps = $props();
</script>

<svelte:head>
	<title>{params.word} – Hanzi Dictionary</title>
	<meta name="description" content="Meaning and pronunciation of {params.word}" />
</svelte:head>

<DictionaryPage word={params.word} />
