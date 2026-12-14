<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import Search from '#lib/components/Search.svelte';
	import { Search as SearchIcon } from '@lucide/svelte';
	import { afterNavigate } from '$app/navigation';
	import type { RouteId } from '$app/types';

	const { commonHanzi }: { commonHanzi: string[] } = $props();
	const MILLISECONDS_PER_DAY = 86_400_000;

	const localDayNumber = (date: Date): number =>
		Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MILLISECONDS_PER_DAY;

	let symbolOfTheDay = $state<string | null>(null);
	const symbolOfTheDayURL = $derived(
		symbolOfTheDay !== null ? resolve('/(app)/dict/[word]', { word: symbolOfTheDay }) : resolve('')
	);

	onMount(() => {
		symbolOfTheDay = commonHanzi[localDayNumber(new Date()) % commonHanzi.length];
	});

	const dictionary = { href: resolve(''), label: 'Dictionary' };
	const reader = { href: resolve('segmentation'), label: 'Reader' };
	const about = { href: resolve('about'), label: 'About' };
	const links = [dictionary, reader, about];

	type AppRouteId = Extract<RouteId, `/(app)${string}`>;
	const activeLinkByRoute: Record<AppRouteId, (typeof links)[number]> = {
		'/(app)': dictionary,
		'/(app)/dict/[word]': dictionary,
		'/(app)/segmentation': reader,
		'/(app)/segmentation/[text]': reader,
		'/(app)/about': about
	};

	const activeLink = $derived(
		page.route.id === null ? undefined : activeLinkByRoute[page.route.id as AppRouteId]
	);

	let dialog: HTMLDialogElement;
	let search: Search;

	afterNavigate(({ shallow, type }) => {
		if (shallow && type === 'goto') return;

		return dialog.close();
	});

	const onKeyDown = (e: KeyboardEvent): void => {
		if (e.key !== 'k' || !(e.ctrlKey || e.metaKey)) return;
		e.preventDefault();
		dialog.showModal();
		search.focus();
	};
</script>

<svelte:window onkeydown={onKeyDown} />

<header
	class="sticky top-0 z-10 border-b border-paper-200 bg-white/70 backdrop-blur-md dark:border-paper-800 dark:bg-black/30"
>
	<div class="mx-auto flex w-full max-w-5xl items-center gap-4 px-4 py-3 sm:px-6">
		<a href={symbolOfTheDayURL} class="group flex items-center gap-2.5">
			<span
				class="grid size-8 place-items-center rounded-lg bg-ink-600 font-serif text-lg leading-none font-semibold text-white shadow-sm"
				aria-hidden="true">{symbolOfTheDay}</span
			>
			<span class="flex flex-col leading-tight">
				<span class="font-serif text-base font-semibold text-paper-900 dark:text-paper-50">
					Hanzi
				</span>
				<span class="text-[0.7rem] tracking-wide text-paper-500 uppercase dark:text-paper-400">
					Chinese
				</span>
			</span>
		</a>

		<nav class="ml-auto flex items-center">
			<ul class="flex items-center gap-1">
				{#each links as link (link.href)}
					{@const current = activeLink === link}
					<li>
						<a
							href={link.href}
							aria-current={current ? 'page' : undefined}
							class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:bg-paper-200/70 dark:hover:bg-paper-800
								{current
								? 'bg-paper-200/60 text-ink-700 dark:bg-paper-800 dark:text-ink-300'
								: 'text-paper-500 dark:text-paper-400'}"
						>
							{link.label}
						</a>
					</li>
				{/each}
			</ul>

			<button class="md:hidden" onclick={() => dialog.showModal()}>
				<SearchIcon class="mx-3 size-4 text-paper-500 dark:text-paper-400" />
			</button>

			<dialog
				bind:this={dialog}
				closedby="any"
				class="mx-auto mt-4 w-full overscroll-contain rounded-xl shadow-2xl shadow-black backdrop:bg-paper-900/40 backdrop:backdrop-blur-md"
			>
				<Search selected={null} bind:this={search} />
			</dialog>
		</nav>
	</div>
</header>
