<script lang="ts">
	import type { DictEntryOrComponent } from '#lib/dictionary/types.ts';
	import { getPopupState } from '#lib/state/popupState.svelte.ts';
	import { getEntryURL } from '#lib/state/embeddedState.svelte.ts';
	import { afterNavigate } from '$app/navigation';

	const popupState = $derived(getPopupState());
	let shownEntry = $state.raw<DictEntryOrComponent | null>(null);

	let isHovered = $state(false);
	let hidePopupTimeout: ReturnType<typeof setTimeout> | undefined;

	let popover: HTMLElement;
	let currentAnchor: HTMLElement | null = null;
	$effect(() => {
		clearTimeout(hidePopupTimeout);
		hidePopupTimeout = undefined;

		if (popupState !== null) {
			currentAnchor?.style.removeProperty('anchor-name');
			currentAnchor = popupState.anchorElement;
			currentAnchor.style.setProperty('anchor-name', '--entry-popup');
			shownEntry = popupState.entry;
			popover.showPopover();
		} else if (!isHovered) {
			hidePopupTimeout = setTimeout(() => popover.hidePopover(), 250);
		}
	});

	afterNavigate(() => {
		popover.hidePopover();
	});
</script>

<a
	bind:this={popover}
	onpointerenter={() => (isHovered = true)}
	onpointerleave={() => (isHovered = false)}
	popover="hint"
	href={shownEntry ? getEntryURL(shownEntry.text) : undefined}
	class="entry-popup m-0 rounded-sm px-4 py-2 shadow-sm shadow-black [position-anchor:--entry-popup] [position-area:top]"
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
			<span
				class="open-hint mt-1 items-center justify-end gap-1 border-t border-paper-500/30 pt-1 text-sm text-ink-600 dark:text-ink-300"
			>
				Open entry <span aria-hidden="true">→</span>
			</span>
		</div>
	{/if}
</a>

<style>
	.entry-popup {
		opacity: 0;
	}

	.entry-popup:popover-open {
		opacity: 1;
	}

	.open-hint {
		display: none;
	}

	@media (hover: none) {
		.open-hint {
			display: flex;
		}
	}

	@media (hover: hover) {
		.entry-popup {
			transition-property: opacity, display, overlay;
			transition-behavior: allow-discrete;
			transition-duration: 500ms;
			transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
		}

		@starting-style {
			.entry-popup:popover-open {
				opacity: 0;
			}
		}
	}
</style>
