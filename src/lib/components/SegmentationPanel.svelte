<script lang="ts">
	import { segmentText } from '$lib/dictionary/segmentation';
	import { dictionary } from '$lib/state/dictionaryState.svelte';
	import DictionaryLink from '$lib/components/dictionary/DictionaryLink.svelte';
	import { resolve } from '$app/paths';
	import { getSegmentationTextState } from '$lib/state/segmentationTextState.svelte';
	import Speaker from '$lib/components/Speaker.svelte';
	import { Check as CheckIcon, Clipboard as ClipboardIcon } from '@lucide/svelte';

	const COPIED_FEEDBACK_MS = 1500;

	const pillButtonClass =
		'flex cursor-pointer items-center gap-2 rounded bg-paper-300/40 px-4 py-2 transition-colors outline-none hover:bg-paper-300 focus-visible:ring-3 focus-visible:ring-ink-500/30 active:bg-paper-400/60 dark:bg-paper-700/40 dark:hover:bg-paper-700 dark:active:bg-paper-600';

	let speaking = $state(false);
	const speakerText = $derived(speaking ? 'Stop' : 'Play text');

	const textState = getSegmentationTextState();
	let segments: string[] = $derived(segmentText(dictionary(), textState.text));

	let copied = $state(false);
	let resetCopiedTimeout: ReturnType<typeof setTimeout> | undefined;
	const CopyIcon = $derived(copied ? CheckIcon : ClipboardIcon);

	const writePinyin = async () => {
		const pinyin = segments
			.map((segment) => dictionary().lookup(segment)?.meanings?.at(0)?.pinyin ?? segment)
			.join(' ');
		await navigator.clipboard.writeText(pinyin);
		copied = true;
		clearTimeout(resetCopiedTimeout);
		resetCopiedTimeout = setTimeout(() => (copied = false), COPIED_FEEDBACK_MS);
	};

	$effect(() => () => clearTimeout(resetCopiedTimeout));
</script>

<article class="flex min-h-0 flex-col gap-3">
	{#if segments.length > 0}
		<div class="mx-auto mt-4 flex gap-4">
			<Speaker text={textState.text} bind:speaking class={pillButtonClass}>
				{speakerText}
			</Speaker>

			<button class={['group', pillButtonClass]} onclick={writePinyin}>
				<CopyIcon class="group-hover:scale-125 motion-safe:transition-transform" />
				<span aria-live="polite">{copied ? 'Copied!' : 'Copy pinyin'}</span>
			</button>
		</div>

		<div
			class="mb-4 rounded-md bg-paper-300 p-2 font-serif text-2xl leading-loose font-medium whitespace-pre-wrap dark:bg-paper-700"
		>
			{#each segments as segment, index (index)}
				{#if segment.trim().length === 0}
					{segment}
				{:else}
					<span class="mx-[0.3em] inline-block">
						<DictionaryLink text={segment} current={null} showRuby />
					</span>
				{/if}
			{/each}
		</div>
	{/if}
	<textarea
		bind:value={textState.text}
		rows="4"
		lang="zh"
		placeholder="Enter chinese text"
		class="w-full resize-y rounded-lg border border-paper-200 bg-white px-3 py-2 font-serif shadow-sm transition outline-none placeholder:font-sans placeholder:text-sm focus:border-ink-500 focus:ring-3 focus:ring-ink-500/30 dark:border-paper-700
     dark:bg-black/20 dark:placeholder:text-paper-400"></textarea>
	<a
		href={textState.text
			? resolve('/(app)/segmentation/[text]', { text: encodeURIComponent(textState.text) })
			: resolve('/(app)/segmentation')}
		title="Update the address bar with a shareable link to this text"
		class="self-end rounded-md px-2 py-1 text-sm text-ink-500 transition-colors hover:bg-paper-200 hover:underline dark:hover:bg-paper-700"
		class:invisible={textState.text.trim().length === 0}>Link to this text</a
	>
</article>
