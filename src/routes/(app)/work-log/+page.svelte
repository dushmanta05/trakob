<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let errors = $derived.by((): Record<string, string> => {
		if (!form || !('errors' in form)) return {};
		return form.errors as Record<string, string>;
	});
	let success = $derived(form && 'success' in form ? form.success : null);
</script>

<svelte:head>
	<title>Work Log · Trakob</title>
</svelte:head>

<section class="max-w-3xl">
	<p class="text-xs font-medium tracking-[0.2em] text-neutral-500 uppercase">Work Log</p>
	<h1 class="mt-3 text-3xl font-semibold tracking-tight">The source of truth for every bullet.</h1>
	<p class="mt-3 text-sm text-neutral-400">
		Employments and entries are structured facts. Tailoring may reword a bullet, but it may not
		invent one.
	</p>
</section>

{#if success}
	<p
		class="mt-6 rounded-md border border-emerald-900/60 bg-emerald-950/40 p-3 text-sm text-emerald-200"
	>
		{success}
	</p>
{/if}

{#if Object.keys(errors).length > 0}
	<div class="mt-6 rounded-md border border-rose-900/60 bg-rose-950/40 p-3 text-sm text-rose-200">
		<ul class="grid gap-1">
			{#each Object.entries(errors) as [field, message] (field)}
				<li><span class="font-medium">{field}</span>: {message}</li>
			{/each}
		</ul>
	</div>
{/if}

<section class="mt-10 rounded-xl border border-neutral-800 p-6">
	<h2 class="text-lg font-medium">Employments</h2>
	<form method="POST" action="?/createEmployment" class="mt-5 grid gap-3 sm:grid-cols-2">
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">Company</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="company"
				placeholder="HyScaler"
				required
			/>
		</label>
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">Title</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="title"
				placeholder="SDE-1"
				required
			/>
		</label>
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">Start date</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="startDate"
				type="date"
				required
			/>
		</label>
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">End date</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="endDate"
				type="date"
			/>
		</label>
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">Location</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="location"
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
		<div class="sm:col-span-2">
			<button
				class="rounded-md border border-neutral-700 px-4 py-2 text-sm hover:border-neutral-500"
				type="submit"
			>
				Add role
			</button>
		</div>
	</form>

	<div class="mt-6 grid gap-3">
		{#each data.employments as employment (employment.id)}
			<details class="rounded-lg border border-neutral-800 p-4">
				<summary class="cursor-pointer">
					<span class="font-medium">{employment.company}</span>
					<span class="text-neutral-400"> · {employment.title}</span>
					<span class="text-xs text-neutral-500">
						{employment.startDate} – {employment.endDate ?? 'Present'}
					</span>
				</summary>
				<form method="POST" action="?/updateEmployment" class="mt-4 grid gap-3 sm:grid-cols-2">
					<input type="hidden" name="id" value={employment.id} />
					<label class="grid gap-1.5 text-sm">
						<span class="text-neutral-400">Company</span>
						<input
							class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
							name="company"
							value={employment.company}
							required
						/>
					</label>
					<label class="grid gap-1.5 text-sm">
						<span class="text-neutral-400">Title</span>
						<input
							class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
							name="title"
							value={employment.title}
							required
						/>
					</label>
					<label class="grid gap-1.5 text-sm">
						<span class="text-neutral-400">Start date</span>
						<input
							class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
							name="startDate"
							type="date"
							value={employment.startDate}
							required
						/>
					</label>
					<label class="grid gap-1.5 text-sm">
						<span class="text-neutral-400">End date</span>
						<input
							class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
							name="endDate"
							type="date"
							value={employment.endDate ?? ''}
						/>
					</label>
					<label class="grid gap-1.5 text-sm">
						<span class="text-neutral-400">Location</span>
						<input
							class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
							name="location"
							value={employment.location ?? ''}
						/>
					</label>
					<label class="grid gap-1.5 text-sm">
						<span class="text-neutral-400">Sort order</span>
						<input
							class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
							name="sortOrder"
							type="number"
							value={employment.sortOrder}
						/>
					</label>
					<div class="flex items-center gap-3 sm:col-span-2">
						<button class="rounded-md border border-neutral-700 px-3 py-1.5 text-sm" type="submit">
							Save role
						</button>
					</div>
				</form>
				<form method="POST" action="?/deleteEmployment" class="mt-3">
					<input type="hidden" name="id" value={employment.id} />
					<button class="text-xs text-rose-300 hover:text-rose-200" type="submit">
						Delete role and its entries
					</button>
				</form>
			</details>
		{/each}
	</div>
</section>

<section class="mt-10 rounded-xl border border-neutral-800 p-6">
	<h2 class="text-lg font-medium">Add a Work Log entry</h2>
	<form method="POST" action="?/createEntry" class="mt-5 grid gap-3 sm:grid-cols-2">
		<label class="grid gap-1.5 text-sm sm:col-span-2">
			<span class="text-neutral-400">Employment</span>
			<select
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="employmentId"
				required
			>
				<option value="">Choose a role</option>
				{#each data.employments as employment (employment.id)}
					<option value={employment.id}>{employment.company} · {employment.title}</option>
				{/each}
			</select>
		</label>
		<label class="grid gap-1.5 text-sm">
			<span class="text-neutral-400">Title</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="title"
				placeholder="Redis aggregated cache"
				required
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
		<label class="grid gap-1.5 text-sm sm:col-span-2">
			<span class="text-neutral-400">What I did</span>
			<textarea
				class="min-h-24 rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="description"
				placeholder="Used HSET/ZSET structures instead of plain key-value caching"
				required></textarea>
		</label>
		<label class="grid gap-1.5 text-sm sm:col-span-2">
			<span class="text-neutral-400">Impact</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="impact"
				placeholder="Cache lookup time down 40%"
			/>
		</label>
		<label class="grid gap-1.5 text-sm sm:col-span-2">
			<span class="text-neutral-400">Original bullet (baseline)</span>
			<textarea
				class="min-h-20 rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="originalBullet"></textarea>
		</label>
		<label class="grid gap-1.5 text-sm sm:col-span-2">
			<span class="text-neutral-400">Categories (comma separated)</span>
			<input
				class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
				name="categories"
				placeholder="backend, performance, caching"
			/>
		</label>
		<fieldset class="sm:col-span-2">
			<legend class="text-sm text-neutral-400">Tech used</legend>
			<div class="mt-2 flex flex-wrap gap-x-4 gap-y-2">
				{#each data.skills as skill (skill.id)}
					<label class="flex items-center gap-2 text-sm text-neutral-300">
						<input type="checkbox" name="skillIds" value={skill.id} class="size-4" />
						{skill.name}
					</label>
				{/each}
			</div>
		</fieldset>
		<label class="flex items-center gap-2 text-sm text-neutral-300">
			<input type="checkbox" name="includeInResume" class="size-4" checked />
			Include in resume pool
		</label>
		<label class="flex items-center gap-2 text-sm text-neutral-300">
			<input type="checkbox" name="pinned" class="size-4" />
			Pin this entry
		</label>
		<div class="sm:col-span-2">
			<button
				class="rounded-md bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-950 hover:bg-white"
				type="submit"
			>
				Add entry
			</button>
		</div>
	</form>
</section>

<section class="mt-10">
	<h2 class="text-lg font-medium">Entries ({data.entries.length})</h2>

	<div class="mt-5 grid gap-4">
		{#each data.entries as entry (entry.id)}
			<article class="rounded-xl border border-neutral-800 p-5">
				<div class="flex flex-wrap items-start justify-between gap-3">
					<div>
						<h3 class="font-medium">{entry.title}</h3>
						<p class="mt-1 text-sm text-neutral-400">{entry.description}</p>
						{#if entry.impact}
							<p class="mt-1 text-sm text-emerald-300">{entry.impact}</p>
						{/if}
						<div class="mt-3 flex flex-wrap gap-2 text-[11px] text-neutral-500">
							{#each entry.categories as category (category)}
								<span class="rounded-full border border-neutral-800 px-2 py-0.5">{category}</span>
							{/each}
							{#each entry.skills as skill (skill.id)}
								<span class="rounded-full bg-neutral-900 px-2 py-0.5">{skill.name}</span>
							{/each}
							{#if entry.pinned}<span class="text-amber-300">pinned</span>{/if}
							{#if !entry.includeInResume}<span class="text-neutral-500">work-log only</span>{/if}
						</div>
					</div>
					<form method="POST" action="?/deleteEntry">
						<input type="hidden" name="id" value={entry.id} />
						<button class="text-xs text-rose-300 hover:text-rose-200" type="submit">Delete</button>
					</form>
				</div>

				{#if entry.originalBullet}
					<p
						class="mt-4 rounded-md border border-neutral-800 bg-neutral-900/60 p-3 text-xs text-neutral-400"
					>
						<span class="font-medium text-neutral-300">Original:</span>
						{entry.originalBullet}
					</p>
				{/if}

				<div class="mt-4 grid gap-3">
					{#each entry.variants as variant (variant.id)}
						<div
							class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-neutral-800 p-3"
						>
							<div>
								<p class="text-xs text-neutral-500">{variant.label}</p>
								<p class="text-sm">{variant.text}</p>
								<p class="mt-1 text-[11px] text-neutral-500">
									{variant.approved ? 'approved' : 'draft'}
								</p>
							</div>
							<div class="flex items-center gap-3">
								<form method="POST" action="?/updateVariant">
									<input type="hidden" name="id" value={variant.id} />
									<input type="hidden" name="approved" value={String(!variant.approved)} />
									<button class="text-xs text-neutral-300 hover:text-neutral-100" type="submit">
										{variant.approved ? 'Unapprove' : 'Approve'}
									</button>
								</form>
								<form method="POST" action="?/deleteVariant">
									<input type="hidden" name="id" value={variant.id} />
									<button class="text-xs text-rose-300 hover:text-rose-200" type="submit">
										Delete
									</button>
								</form>
							</div>
						</div>
					{/each}

					<form
						method="POST"
						action="?/addVariant"
						class="grid gap-2 sm:grid-cols-[10rem_1fr_auto]"
					>
						<input type="hidden" name="workEntryId" value={entry.id} />
						<input
							class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm"
							name="label"
							placeholder="short"
							required
						/>
						<input
							class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm"
							name="text"
							placeholder="A shorter bullet"
							required
						/>
						<button
							class="rounded-md border border-neutral-700 px-3 py-2 text-sm hover:border-neutral-500"
							type="submit"
						>
							Add variant
						</button>
					</form>
				</div>

				<details class="mt-4">
					<summary class="cursor-pointer text-xs text-neutral-400">Edit entry</summary>
					<form method="POST" action="?/updateEntry" class="mt-4 grid gap-3 sm:grid-cols-2">
						<input type="hidden" name="id" value={entry.id} />
						<label class="grid gap-1.5 text-sm sm:col-span-2">
							<span class="text-neutral-400">Employment</span>
							<select
								class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
								name="employmentId"
								required
							>
								{#each data.employments as employment (employment.id)}
									<option value={employment.id} selected={employment.id === entry.employmentId}>
										{employment.company} · {employment.title}
									</option>
								{/each}
							</select>
						</label>
						<label class="grid gap-1.5 text-sm">
							<span class="text-neutral-400">Title</span>
							<input
								class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
								name="title"
								value={entry.title}
								required
							/>
						</label>
						<label class="grid gap-1.5 text-sm">
							<span class="text-neutral-400">Sort order</span>
							<input
								class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
								name="sortOrder"
								type="number"
								value={entry.sortOrder}
							/>
						</label>
						<label class="grid gap-1.5 text-sm sm:col-span-2">
							<span class="text-neutral-400">What I did</span>
							<textarea
								class="min-h-24 rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
								name="description"
								required>{entry.description}</textarea
							>
						</label>
						<label class="grid gap-1.5 text-sm sm:col-span-2">
							<span class="text-neutral-400">Impact</span>
							<input
								class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
								name="impact"
								value={entry.impact ?? ''}
							/>
						</label>
						<label class="grid gap-1.5 text-sm sm:col-span-2">
							<span class="text-neutral-400">Original bullet</span>
							<textarea
								class="min-h-20 rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
								name="originalBullet">{entry.originalBullet ?? ''}</textarea
							>
						</label>
						<label class="grid gap-1.5 text-sm sm:col-span-2">
							<span class="text-neutral-400">Categories</span>
							<input
								class="rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
								name="categories"
								value={entry.categories.join(', ')}
							/>
						</label>
						<fieldset class="sm:col-span-2">
							<legend class="text-sm text-neutral-400">Tech used</legend>
							<div class="mt-2 flex flex-wrap gap-x-4 gap-y-2">
								{#each data.skills as skill (skill.id)}
									<label class="flex items-center gap-2 text-sm text-neutral-300">
										<input
											type="checkbox"
											name="skillIds"
											value={skill.id}
											class="size-4"
											checked={entry.skills.some((selected) => selected.id === skill.id)}
										/>
										{skill.name}
									</label>
								{/each}
							</div>
						</fieldset>
						<label class="flex items-center gap-2 text-sm text-neutral-300">
							<input
								type="checkbox"
								name="includeInResume"
								class="size-4"
								checked={entry.includeInResume}
							/>
							Include in resume pool
						</label>
						<label class="flex items-center gap-2 text-sm text-neutral-300">
							<input type="checkbox" name="pinned" class="size-4" checked={entry.pinned} />
							Pin this entry
						</label>
						<div class="sm:col-span-2">
							<button
								class="rounded-md border border-neutral-700 px-3 py-1.5 text-sm hover:border-neutral-500"
								type="submit"
							>
								Save entry
							</button>
						</div>
					</form>
				</details>
			</article>
		{/each}
	</div>
</section>
