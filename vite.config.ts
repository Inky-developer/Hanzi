import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

const isDev = process.argv.includes('dev');

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			paths: {
				base: isDev ? '' : (process.env.BASE_PATH as `/${string}`)
			},
			serviceWorker: {
				register: !isDev
			},
			adapter: adapter({
				pages: 'build',
				assets: 'build',
				// Building for github pages, which uses 404 for unknown urls
				// Svelte then handles these
				fallback: '404.html',
				precompress: true,
				strict: true
			})
		})
	],
	resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
	test: {
		setupFiles: ['./src/test_setup.ts']
	}
});
