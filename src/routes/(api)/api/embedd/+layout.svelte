<script lang="ts">
	import '#lib/theme.css';
	import type { LayoutProps } from './$types';
	import initializeAppState from '#lib/state/initializeAppState.svelte.ts';
	import BackButton from './BackButton.svelte';
	import EntryInfoPopup from '#lib/components/dictionary/EntryInfoPopup.svelte';

	let { children, data }: LayoutProps = $props();

	initializeAppState(() => data.dictionary, 'embedded');
</script>

<svelte:head>
	<meta name="responsive-embedded-sizing" />
</svelte:head>

<div class="flex flex-col text-paper-800 antialiased dark:text-paper-100">
	<EntryInfoPopup />

	<div>
		<BackButton />
	</div>
	{@render children()}
</div>
