<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let errors = $derived.by((): Record<string, string> => {
		if (!form || !('errors' in form)) return {};
		return form.errors as Record<string, string>;
	});
	let success = $derived(form && 'success' in form ? form.success : null);
	let groups = $derived(
		[...new Set(data.skills.map((skill) => skill.groupName))].map((group) => ({
			group,
			skills: data.skills.filter((skill) => skill.groupName === group)
		}))
	);
</script>

<svelte:head>
	<title>Profile · Trakob</title>
</svelte:head>

<section class="max-w-3xl">
	<p class="text-xs font-medium tracking-[0.2em] text-neutral-500 uppercase">Profile</p>
	<h1 class="mt-3 text-3xl font-semibold tracking-tight">The facts that stay stable.</h1>
	<p class="mt-3 text-sm text-neutral-400">
		Contact details, education, activities, and the skill vocabulary used by the Work Log.
	</p>
</section>

{#if success}
	<p
		class="mt-6 rounded-md border border-emerald-900/60 bg-emerald-950/40 p-3 text-sm text-emerald-200"
	>
		{success}
	</p>
{/if}

<section class="mt-10 rounded-xl border border-neutral-800 p-6">
	<h2 class="text-lg font-medium">Header and links</h2>
	<form method="POST" action="?/saveProfile" class="mt-5 grid gap-4 sm:grid-cols-2">
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">Full name</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="fullName"
				value={data.profile?.fullName ?? ''}
				required
			/>
			{#if errors.fullName}<span class="text-xs text-rose-300">{errors.fullName}</span>{/if}
		</label>
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">Phone</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="phone"
				value={data.profile?.phone ?? ''}
			/>
		</label>
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">Email</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="email"
				type="email"
				value={data.profile?.email ?? ''}
			/>
			{#if errors.email}<span class="text-xs text-rose-300">{errors.email}</span>{/if}
		</label>
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">Location</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="location"
				value={data.profile?.location ?? ''}
			/>
		</label>
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">GitHub URL</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="githubUrl"
				type="url"
				value={data.profile?.githubUrl ?? ''}
			/>
			{#if errors.githubUrl}<span class="text-xs text-rose-300">{errors.githubUrl}</span>{/if}
		</label>
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">LinkedIn URL</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="linkedinUrl"
				type="url"
				value={data.profile?.linkedinUrl ?? ''}
			/>
			{#if errors.linkedinUrl}<span class="text-xs text-rose-300">{errors.linkedinUrl}</span>{/if}
		</label>
		<label class="grid gap-1.5 text-sm sm:col-span-2">
			<span class="text-neutral-400">Portfolio URL</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="portfolioUrl"
				type="url"
				value={data.profile?.portfolioUrl ?? ''}
			/>
			{#if errors.portfolioUrl}<span class="text-xs text-rose-300">{errors.portfolioUrl}</span>{/if}
		</label>

		<label class="grid gap-1.5 text-sm sm:col-span-2">
			<span class="text-neutral-400">Education (JSON array)</span>
			<textarea
				class="min-h-40 rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 font-mono text-xs"
				name="education">{JSON.stringify(data.profile?.education ?? [], null, 2)}</textarea
			>
			{#if errors.education}<span class="text-xs text-rose-300">{errors.education}</span>{/if}
		</label>

		<label class="grid gap-1.5 text-sm sm:col-span-2">
			<span class="text-neutral-400">Other activities (JSON array)</span>
			<textarea
				class="min-h-40 rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 font-mono text-xs"
				name="otherActivities"
				>{JSON.stringify(data.profile?.otherActivities ?? [], null, 2)}</textarea
			>
			{#if errors.otherActivities}<span class="text-xs text-rose-300">
					{errors.otherActivities}
				</span>{/if}
		</label>

		<div class="sm:col-span-2">
			<button
				class="rounded-md bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-950 hover:bg-white"
				type="submit"
			>
				Save profile
			</button>
		</div>
	</form>
</section>

<section class="mt-10 rounded-xl border border-neutral-800 p-6">
	<div class="flex flex-wrap items-start justify-between gap-4">
		<div>
			<h2 class="text-lg font-medium">Skills</h2>
			<p class="mt-1 text-sm text-neutral-400">
				Aliases feed JD matching. Skills with “show in resume” off stay in the Work Log but not in
				the printed skills line.
			</p>
		</div>
	</div>

	<form method="POST" action="?/createSkill" class="mt-5 grid gap-3 sm:grid-cols-2">
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">Name</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="name"
				placeholder="Redis"
				required
			/>
			{#if errors.name}<span class="text-xs text-rose-300">{errors.name}</span>{/if}
		</label>
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">Group</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="groupName"
				list="skill-groups"
				placeholder="Databases"
				required
			/>
			{#if errors.groupName}<span class="text-xs text-rose-300">{errors.groupName}</span>{/if}
		</label>
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">Aliases (comma separated)</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="aliases"
				placeholder="postgres, pg"
			/>
		</label>
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">Sort order</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="sortOrder"
				type="number"
				value="0"
			/>
		</label>
		<label class="flex items-center gap-2 text-sm text-neutral-300">
			<input type="checkbox" name="isPrimary" class="size-4" checked />
			Primary skill
		</label>
		<label class="flex items-center gap-2 text-sm text-neutral-300">
			<input type="checkbox" name="includeInResume" class="size-4" checked />
			Show in resume
		</label>
		<div class="sm:col-span-2">
			<button
				class="rounded-md border border-neutral-700 px-4 py-2 text-sm hover:border-neutral-500"
				type="submit"
			>
				Add skill
			</button>
		</div>
	</form>

	<datalist id="skill-groups">
		<option value="Languages"></option>
		<option value="Frameworks & Libraries"></option>
		<option value="Databases"></option>
		<option value="Tools & Platforms"></option>
	</datalist>

	<div class="mt-8 grid gap-6">
		{#each groups as group (group.group)}
			<div>
				<h3 class="text-xs font-medium tracking-[0.16em] text-neutral-500 uppercase">
					{group.group}
				</h3>
				<div class="mt-3 divide-y divide-neutral-800 rounded-lg border border-neutral-800">
					{#each group.skills as skill (skill.id)}
						<div class="p-3">
							<div class="flex flex-wrap items-center justify-between gap-3">
								<div>
									<span class="text-sm font-medium">{skill.name}</span>
									{#if skill.aliases.length > 0}
										<span class="ml-2 text-xs text-neutral-500">{skill.aliases.join(', ')}</span>
									{/if}
									<div class="mt-1 flex gap-2 text-[11px] text-neutral-500">
										{#if skill.isPrimary}<span>primary</span>{/if}
										<span>{skill.includeInResume ? 'in resume' : 'work log only'}</span>
									</div>
								</div>
								<form method="POST" action="?/deleteSkill">
									<input type="hidden" name="id" value={skill.id} />
									<button class="text-xs text-rose-300 hover:text-rose-200" type="submit">
										Delete
									</button>
								</form>
							</div>

							<details class="mt-3">
								<summary class="cursor-pointer text-xs text-neutral-400">Edit</summary>
								<form method="POST" action="?/updateSkill" class="mt-3 grid gap-3 sm:grid-cols-2">
									<input type="hidden" name="id" value={skill.id} />
									<label class="grid gap-1.5 text-sm">
										<span class="text-neutral-400">Name</span>
										<input
											class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
											name="name"
											value={skill.name}
											required
										/>
									</label>
									<label class="grid gap-1.5 text-sm">
										<span class="text-neutral-400">Group</span>
										<input
											class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
											name="groupName"
											value={skill.groupName}
											required
										/>
									</label>
									<label class="grid gap-1.5 text-sm">
										<span class="text-neutral-400">Aliases</span>
										<input
											class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
											name="aliases"
											value={skill.aliases.join(', ')}
										/>
									</label>
									<label class="grid gap-1.5 text-sm">
										<span class="text-neutral-400">Sort order</span>
										<input
											class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
											name="sortOrder"
											type="number"
											value={skill.sortOrder}
										/>
									</label>
									<label class="flex items-center gap-2 text-sm text-neutral-300">
										<input
											type="checkbox"
											name="isPrimary"
											class="size-4"
											checked={skill.isPrimary}
										/>
										Primary
									</label>
									<label class="flex items-center gap-2 text-sm text-neutral-300">
										<input
											type="checkbox"
											name="includeInResume"
											class="size-4"
											checked={skill.includeInResume}
										/>
										Show in resume
									</label>
									<div class="sm:col-span-2">
										<button
											class="rounded-md border border-neutral-700 px-3 py-1.5 text-sm hover:border-neutral-500"
											type="submit"
										>
											Save skill
										</button>
									</div>
								</form>
							</details>
						</div>
					{/each}
				</div>
			</div>
		{/each}
	</div>
</section>
