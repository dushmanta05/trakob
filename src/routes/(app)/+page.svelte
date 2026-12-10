<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let healthy = $derived(data.health.status === 'ok');
</script>

<section class="max-w-3xl">
	<p class="text-xs font-medium tracking-[0.2em] text-neutral-500 uppercase">
		Personal job tracker
	</p>
	<h1 class="mt-4 text-4xl font-semibold tracking-tight">Your resume, grounded in real work.</h1>
	<p class="mt-4 text-neutral-400">
		Build the Work Log once. Every tailored resume, cover letter, and interview story will draw from
		the same verified facts.
	</p>
</section>

<div class="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
	<a
		class="rounded-xl border border-neutral-800 p-5 transition-colors hover:border-neutral-700"
		href={resolve('/(app)/profile')}
	>
		<p class="text-xs tracking-[0.16em] text-neutral-500 uppercase">Skills</p>
		<p class="mt-2 text-3xl font-semibold">{data.counts.skills}</p>
		<p class="mt-1 text-sm text-neutral-400">Profile vocabulary</p>
	</a>
	<a
		class="rounded-xl border border-neutral-800 p-5 transition-colors hover:border-neutral-700"
		href={resolve('/(app)/work-log')}
	>
		<p class="text-xs tracking-[0.16em] text-neutral-500 uppercase">Employments</p>
		<p class="mt-2 text-3xl font-semibold">{data.counts.employments}</p>
		<p class="mt-1 text-sm text-neutral-400">Roles on record</p>
	</a>
	<a
		class="rounded-xl border border-neutral-800 p-5 transition-colors hover:border-neutral-700"
		href={resolve('/(app)/work-log')}
	>
		<p class="text-xs tracking-[0.16em] text-neutral-500 uppercase">Work entries</p>
		<p class="mt-2 text-3xl font-semibold">{data.counts.entries}</p>
		<p class="mt-1 text-sm text-neutral-400">{data.counts.resumeEntries} in the resume pool</p>
	</a>
	<div class="rounded-xl border border-neutral-800 p-5">
		<p class="text-xs tracking-[0.16em] text-neutral-500 uppercase">System</p>
		<div class="mt-3 flex items-center gap-2">
			<span
				class:bg-emerald-400={healthy}
				class:bg-rose-400={!healthy}
				class="size-2.5 rounded-full"
			></span>
			<span class="text-sm">{healthy ? 'Healthy' : 'Degraded'}</span>
		</div>
		<p class="mt-1 text-xs text-neutral-500">
			DB {data.health.checks.database.status} · Redis {data.health.checks.redis.status}
		</p>
	</div>
</div>

<section class="mt-10 rounded-xl border border-neutral-800 p-6">
	<h2 class="text-lg font-medium">Next step</h2>
	<p class="mt-2 text-sm text-neutral-400">
		Check the seeded profile and Work Log against your current resume, then edit anything that
		drifted.
	</p>
	<div class="mt-4 flex flex-wrap gap-3">
		<a
			class="rounded-md border border-neutral-700 px-4 py-2 text-sm hover:border-neutral-500"
			href={resolve('/(app)/profile')}
		>
			Review profile
		</a>
		<a
			class="rounded-md bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-950 hover:bg-white"
			href={resolve('/(app)/work-log')}
		>
			Review Work Log
		</a>
	</div>
</section>
