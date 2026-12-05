<script lang="ts">
	import { Volume as VolumeIcon, Volume2 as Volume2Icon } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';

	let {
		text,
		speaking = $bindable(false),
		class: extraClass,
		children,
		...props
	}: {
		text: string;
		speaking?: boolean;
		children?: Snippet;
	} & HTMLAttributes<HTMLElement> = $props();

	const Icon = $derived(speaking ? Volume2Icon : VolumeIcon);

	const speak = (): void => {
		const synth = window.speechSynthesis;
		// The dot helps with fade out
		const utterance = new SpeechSynthesisUtterance(text + '。');
		utterance.lang = 'zh-CN';
		utterance.onend = () => {
			speaking = false;
		};
		synth.cancel();
		speaking = true;
		synth.speak(utterance);
	};
</script>

<button onclick={speak} class={['group', extraClass]} {...props}>
	<Icon
		class={[
			'group-hover:scale-125 motion-safe:transition-transform',
			speaking && 'motion-safe:animate-pulse'
		]}
	/>
	{@render children?.()}
</button>
