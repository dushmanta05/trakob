<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { authClient } from '#lib/auth-client.js';
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	let signingOut = $state(false);

	async function signOut() {
		signingOut = true;
		await authClient.signOut();
		await goto(resolve('/login'));
	}
</script>

<div class="min-h-screen">
	<header class="border-b border-neutral-800">
		<nav class="mx-auto flex max-w-5xl items-center justify-between gap-6 px-6 py-4">
			<div class="flex items-center gap-6">
				<a class="text-sm font-semibold tracking-tight" href={resolve('/(app)')}>Trakob</a>
				<div class="hidden items-center gap-5 text-sm text-neutral-400 sm:flex">
					<a class="transition-colors hover:text-neutral-100" href={resolve('/(app)')}>Dashboard</a>
					<a class="transition-colors hover:text-neutral-100" href={resolve('/(app)/profile')}>
						Profile
					</a>
					<a class="transition-colors hover:text-neutral-100" href={resolve('/(app)/work-log')}>
						Work log
					</a>
					<a class="transition-colors hover:text-neutral-100" href={resolve('/(app)/resume')}>
						Resume
					</a>
					<span class="text-neutral-600">Jobs</span>
				</div>
			</div>

			<div class="flex items-center gap-3 text-sm">
				<span class="hidden text-neutral-500 md:inline">{data.user.email}</span>
				<button
					type="button"
					class="rounded-md border border-neutral-800 px-3 py-1.5 text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100 disabled:opacity-50"
					disabled={signingOut}
					onclick={signOut}
				>
					{signingOut ? 'Signing out…' : 'Sign out'}
				</button>
			</div>
		</nav>
	</header>

	<main class="mx-auto max-w-5xl px-6 py-12">
		{@render children()}
	</main>
</div>
