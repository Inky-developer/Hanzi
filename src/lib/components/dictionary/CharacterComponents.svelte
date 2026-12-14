<script lang="ts">
	import type {
		ComponentTag,
		ComponentType,
		DictEntry,
		StrokeComponent
	} from '#lib/dictionary/types.ts';
	import { componentColor } from '#lib/dictionary/componentColor.ts';
	import DictionaryLink from '#lib/components/DictionaryLink.svelte';
	import ClickableHanziText from '#lib/components/ClickableHanziText.svelte';

	const { components, current }: { components: StrokeComponent[]; current: DictEntry } = $props();

	type Tag = { label: string; description: string };

	const TYPE_LABELS: Record<ComponentType, Tag> = {
		iconic: { label: 'Iconic', description: 'Depicts what the character means' },
		meaning: { label: 'Meaning', description: 'Hints at the meaning of the character' },
		sound: { label: 'Sound', description: 'Hints at the pronunciation of the character' },
		remnant: {
			label: 'Remnant',
			description: 'Left over from a component that was partly removed'
		},
		distinguishing: {
			label: 'Distinguishing',
			description: 'Sets the character apart from a similar one'
		},
		unknown: { label: 'Unknown', description: 'The role of this component is unknown' },
		simplified: {
			label: 'Simplified',
			description: 'Introduced when the character was simplified'
		},
		deleted: { label: 'Removed', description: 'No longer part of the modern character' }
	};

	const TAG_LABELS: Record<ComponentTag, Tag> = {
		oldPronunciation: {
			label: 'Old pronunciation',
			description: 'Gives the sound only in Old Chinese'
		},
		isFromOriginalMeaning: {
			label: 'Original meaning',
			description: 'Relates to the original meaning of the character'
		},
		componentModified: {
			label: 'Changed form',
			description: 'Looks different from its standalone form'
		}
	};

	const tagsOf = (component: StrokeComponent): Tag[] => [
		...(component.types?.map((type) => TYPE_LABELS[type]) ?? []),
		...(component.tags?.map((tag) => TAG_LABELS[tag]) ?? [])
	];
</script>

<ul class="flex flex-col gap-2">
	{#each components as component, index (index)}
		<li class="flex flex-col gap-0.5">
			<span class="flex flex-wrap items-center gap-x-2 gap-y-1">
				<span
					class="size-2 shrink-0 rounded-full"
					style:background-color={component.strokes?.length ? componentColor(index) : 'transparent'}
					aria-hidden="true"
				></span>
				{#if component.character !== null}
					<DictionaryLink text={component.character} {current} />
				{/if}
				{#each tagsOf(component) as tag (tag.label)}
					<span
						class="rounded-full bg-paper-200 px-2 py-0.5 font-sans text-xs text-paper-700 dark:bg-paper-800 dark:text-paper-300"
						title={tag.description}
					>
						{tag.label}
					</span>
				{/each}
			</span>
			{#if component.hint}
				<span class="pl-4 text-sm">
					<ClickableHanziText text={component.hint} {current} />
				</span>
			{/if}
		</li>
	{/each}
</ul>
