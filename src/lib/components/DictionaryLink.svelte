<script lang="ts">
	import { type DictEntryOrComponent, dictEntryOrComponentEq } from '#lib/dictionary/types.ts';
	import { dictionary } from '#lib/state/dictionaryState.svelte.ts';
	import { getEntryURL } from '#lib/state/embeddedState.svelte.ts';
	import { hidePopup, showPopup } from '#lib/state/popupState.svelte.ts';

	const {
		text,
		current,
		showRuby
	}: { text: string; current: DictEntryOrComponent | null; showRuby?: true } = $props();

	const entry = $derived(dictionary().lookupEntryOrComponent(text));
	const isCurrent = $derived(
		entry !== null && current !== null && dictEntryOrComponentEq(entry, current)
	);
	const pinyin = $derived(
		entry !== null && entry.type !== 'component'
			? entry.meanings?.map((meaning) => meaning.pinyin).find((pinyin) => pinyin !== null)
			: undefined
	);
	const urlText = $derived(entry?.text ?? text);

	let anchorElement: HTMLAnchorElement | null = null;
	const show = () => {
		if (anchorElement !== null && entry !== null) {
			showPopup(anchorElement, entry);
		}
	};

	const handlePointerEnter = (e: PointerEvent) => {
		if (e.pointerType !== 'touch') {
			show();
		}
	};
	const handlePointerLeave = (e: PointerEvent) => {
		if (e.pointerType !== 'touch') {
			hidePopup();
		}
	};
	const handleFocusIn = () => {
		if (anchorElement?.matches(':focus-visible')) {
			show();
		}
	};
	const handleHrefClick = (e: MouseEvent) => {
		if (e instanceof PointerEvent && e.pointerType === 'touch' && entry !== null) {
			show();
			e.preventDefault();
		}
	};
</script>

{#snippet link()}
	<a
		bind:this={anchorElement}
		onpointerenter={handlePointerEnter}
		onpointerleave={handlePointerLeave}
		onfocusin={handleFocusIn}
		onfocusout={hidePopup}
		href={getEntryURL(urlText)}
		onclick={handleHrefClick}
		class="text-lg text-ink-600 not-italic underline decoration-ink-600/30 underline-offset-4 transition-colors hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-500 dark:text-ink-300 dark:decoration-ink-300/30"
		>{text}</a
	>
{/snippet}

{#if entry !== null && !isCurrent}
	{#if showRuby && pinyin !== undefined}
		<ruby>
			{@render link()}
			<rp>(</rp>
			<rt
				class="pb-0.5 font-sans text-sm font-normal tracking-wide text-paper-700 dark:text-paper-300"
				>{pinyin}</rt
			>
			<rp>)</rp>
		</ruby>
	{:else}
		{@render link()}
	{/if}
{:else}
	<span class="text-lg not-italic">{text}</span>
{/if}
