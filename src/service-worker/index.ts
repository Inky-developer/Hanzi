// Taken from https://svelte.dev/docs/kit/service-workers
// The purpose of this file is to make the website available offline.

import { self } from '$app/service-worker';
import { version } from '$app/env';
import { immutable, assets, prerendered } from '$app/manifest';
import { asset, resolve } from '$app/paths';
import type { Path } from '$app/types';

// Create a unique cache name for this deployment
const CACHE = `cache-${version}`;

const BASE = resolve('');

// The fallback URL, used for github pages where non-pre-rendered pages load inside the 404.html
const FALLBACK = `${BASE}404.html`;

const ASSETS: string[] = [
	...immutable.map((file) => resolve(file.path as Path)), // the Vite output
	// everything in `static`, except the stroke data which is only needed at build time
	...assets
		.filter((file) => file.path !== 'generated/strokes.json')
		.map((file) => asset(file.path)),
	// Every prerendered page, except the per-character stroke endpoints which are too many to precache
	...prerendered
		.filter((page) => !page.path.startsWith('api/stroke/'))
		.map((page) => resolve(page.path)),
	FALLBACK // The fallback for non-prerendered pages
];

self.addEventListener('install', (event) => {
	// Create a new cache and add all files to it
	async function addFilesToCache() {
		const cache = await caches.open(CACHE);
		await cache.addAll(ASSETS);
	}

	event.waitUntil(addFilesToCache());
	void self.skipWaiting();
});

self.addEventListener('activate', (event) => {
	// Remove previous cached data from disk
	async function deleteOldCaches() {
		for (const key of await caches.keys()) {
			if (key !== CACHE) await caches.delete(key);
		}
		await self.clients.claim();
	}

	event.waitUntil(deleteOldCaches());
});

self.addEventListener('fetch', (event) => {
	// ignore POST requests etc
	if (event.request.method !== 'GET') return;

	async function respond() {
		const url = new URL(event.request.url);
		const cache = await caches.open(CACHE);

		// `ASSETS` can always be served from the cache
		if (ASSETS.includes(url.pathname)) {
			const response = await cache.match(url.pathname);
			if (response) {
				return response;
			}
		}

		// Navigation requests can be served from the fallback page
		if (event.request.mode === 'navigate') {
			const response = await cache.match(FALLBACK);
			if (response) {
				return response;
			}
		}

		// for everything else, try the network first, but
		// fall back to the cache if we're offline
		try {
			const response = await fetch(event.request);

			// if we're offline, fetch can return a value that is not a Response
			// instead of throwing - and we can't pass this non-Response to respondWith
			if (!(response instanceof Response)) {
				throw new Error('invalid response from fetch');
			}

			if (response.status === 200 && !response.headers.get('cache-control')?.includes('no-store')) {
				void cache.put(event.request, response.clone());
			}

			return response;
		} catch (err) {
			const response = await cache.match(event.request);

			if (response) {
				return response;
			}

			// if there's no cache, then just error out
			// as there is nothing we can do to respond to this request
			throw err;
		}
	}

	event.respondWith(respond());
});
