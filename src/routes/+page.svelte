<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let healthy = $derived(data.health.status === 'ok');
</script>

<section class="max-w-2xl">
	<p class="text-xs font-medium tracking-[0.2em] text-neutral-500 uppercase">
		Personal job tracker
	</p>
	<h1 class="mt-4 text-4xl font-semibold tracking-tight">The foundation is running.</h1>
	<p class="mt-4 text-neutral-400">
		Phase 0 wires SvelteKit, Postgres, Redis, environment validation, and the health checks that
		every later phase depends on.
	</p>

	<div
		class="mt-8 flex items-center gap-3 rounded-lg border border-neutral-800 bg-neutral-900/60 p-4"
	>
		<span class:bg-emerald-400={healthy} class:bg-rose-400={!healthy} class="size-2.5 rounded-full"
		></span>
		<div>
			<p class="text-sm font-medium">System health</p>
			<p class="text-xs text-neutral-500">
				Database {data.health.checks.database.status} · Redis {data.health.checks.redis.status}
			</p>
		</div>
	</div>
</section>
