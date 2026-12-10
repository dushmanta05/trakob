<script lang="ts">
	import { authClient } from '#lib/auth-client.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let loading = $state(false);
	let error = $state<string | null>(null);

	$effect(() => {
		if (data.error === 'not_owner') {
			error = 'That GitHub account is not the configured owner.';
		}
	});

	async function signIn() {
		loading = true;
		error = null;

		const result = await authClient.signIn.social({
			provider: 'github',
			callbackURL: data.redirectTo
		});

		if (result.error) {
			error = result.error.message ?? 'GitHub sign-in failed.';
			loading = false;
		}
	}
</script>

<svelte:head>
	<title>Sign in · Trakob</title>
</svelte:head>

<section class="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center">
	<p class="text-xs font-medium tracking-[0.2em] text-neutral-500 uppercase">Trakob</p>
	<h1 class="mt-3 text-3xl font-semibold tracking-tight">Sign in to your job tracker.</h1>
	<p class="mt-3 text-sm text-neutral-400">
		This is a single-owner instance. Only the configured GitHub account can continue.
	</p>

	<button
		type="button"
		class="mt-8 inline-flex items-center justify-center rounded-md bg-neutral-100 px-4 py-2.5 text-sm font-medium text-neutral-950 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
		disabled={loading || !data.authConfigured}
		onclick={signIn}
	>
		{loading ? 'Opening GitHub…' : 'Continue with GitHub'}
	</button>

	{#if !data.authConfigured}
		<p
			class="mt-4 rounded-md border border-amber-900/60 bg-amber-950/40 p-3 text-sm text-amber-200"
		>
			GitHub OAuth is not configured yet. Add <code>GITHUB_CLIENT_ID</code>,
			<code>GITHUB_CLIENT_SECRET</code>, <code>BETTER_AUTH_SECRET</code>, and
			<code>OWNER_EMAIL</code> to your environment.
		</p>
	{/if}

	{#if error}
		<p class="mt-4 rounded-md border border-rose-900/60 bg-rose-950/40 p-3 text-sm text-rose-200">
			{error}
		</p>
	{/if}
</section>
