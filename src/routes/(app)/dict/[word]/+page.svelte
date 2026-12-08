<script lang="ts">
	import type { PageProps } from './$types';
	import DictionaryComponent from '$lib/components/dictionary/Dictionary.svelte';

	const { params }: PageProps = $props();
</script>

<svelte:head>
	<title>{params.word} – Hanzi Dictionary</title>
	<meta name="description" content="Meaning and pronunciation of {params.word}" />
</svelte:head>

<DictionaryComponent word={params.word} />
