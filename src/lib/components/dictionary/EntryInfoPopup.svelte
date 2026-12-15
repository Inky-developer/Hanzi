<script lang="ts">
	import type { DictEntryOrComponent } from '#lib/dictionary/types.ts';
	import { getPopupState } from '#lib/state/popupState.svelte.ts';

	const popupState = $derived(getPopupState());
	let shownEntry = $state.raw<DictEntryOrComponent | null>(null);

	let isHovered = $state(false);
	let hidePopupTimeout: ReturnType<typeof setTimeout> | undefined;

	let popover: HTMLElement;
	let currentAnchor: HTMLElement | null = null;
	$effect(() => {
		if (popupState !== null || isHovered) {
			clearTimeout(hidePopupTimeout);
			hidePopupTimeout = undefined;
		}

		if (popupState !== null) {
			currentAnchor?.style.removeProperty('anchor-name');
			currentAnchor = popupState.anchorElement;
			currentAnchor.style.setProperty('anchor-name', '--entry-popup');
			shownEntry = popupState.entry;
			popover.showPopover();
		} else if (!isHovered && hidePopupTimeout === undefined) {
			hidePopupTimeout = setTimeout(() => popover.hidePopover(), 250);
		}
	});
</script>

<div
	bind:this={popover}
	role="tooltip"
	onpointerenter={() => (isHovered = true)}
	onpointerleave={() => (isHovered = false)}
	popover="hint"
	class="m-0 rounded-sm px-4 py-2 opacity-0 shadow-sm shadow-black transition-[opacity,display,overlay] transition-discrete duration-500 [position-anchor:--entry-popup] [position-area:top] open:opacity-100 starting:open:opacity-0"
>
	{#if shownEntry !== null}
		<div class="flex max-w-xs flex-col gap-1">
			<span lang="zh" class="text-2xl">{shownEntry.text}</span>
			{#if shownEntry.type === 'component'}
				<span class="text-sm text-paper-500">Component</span>
				{#if shownEntry.description !== undefined}
					<p class="text-sm">{shownEntry.description}</p>
				{/if}
			{:else if shownEntry.meanings !== undefined}
				<ul class="flex flex-col gap-0.5 text-sm">
					{#each shownEntry.meanings.slice(0, 3) as meaning, index (index)}
						<li>
							{#if meaning.pinyin !== undefined}
								<span class="font-medium">{meaning.pinyin}</span>
							{/if}
							{#if meaning.english !== undefined}
								<span>{meaning.english.join('; ')}</span>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}
</div>
