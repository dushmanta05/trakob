<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { resolve } from '$app/paths';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Trakob</title>
</svelte:head>

<div class="min-h-screen">
	<header class="border-b border-neutral-800">
		<nav class="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
			<a class="text-sm font-semibold tracking-tight" href={resolve('/')}>Trakob</a>
			<div class="flex items-center gap-5 text-sm text-neutral-400">
				<span>Foundation</span>
				<a class="transition-colors hover:text-neutral-100" href={resolve('/api/health')}>Health</a>
			</div>
		</nav>
	</header>

	<main class="mx-auto max-w-5xl px-6 py-12">
		{@render children()}
	</main>
</div>
