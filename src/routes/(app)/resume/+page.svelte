<script lang="ts">
	import { resolve } from '$app/paths';
	import LatexEditor from '#lib/components/LatexEditor.svelte';
	import PdfPreview from '#lib/components/PdfPreview.svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	type CompileError = { line: number | null; message: string };
	type CompileResponse =
		| { ok: true; pageCount: number; pdf: string; cached: boolean }
		| { ok: false; pageCount?: number; errors: CompileError[] };

	const serverSource = $derived(data.source ?? '');
	let source = $state('');
	let pdfData = $state<Uint8Array | null>(null);
	let pageCount = $state<number | null>(null);
	let compileErrors = $state<CompileError[]>([]);
	let compiling = $state(false);
	let editorKey = $state(0);
	let loadedServerSource: string | null = null;
	let compileToken = 0;

	const errors = $derived.by((): Record<string, string> => {
		if (!form || !('errors' in form)) return {};
		return form.errors;
	});

	const versionName = $derived(
		data.selected?.name ?? `Resume ${new Date().toISOString().slice(0, 10)}`
	);

	$effect(() => {
		if (loadedServerSource === serverSource) return;

		loadedServerSource = serverSource;
		source = serverSource;
		editorKey += 1;
		pdfData = null;
		pageCount = data.selected?.pageCount ?? null;
		compileErrors = [];
	});

	$effect(() => {
		const current = source;
		if (!current.trim()) return;

		const timer = setTimeout(() => {
			void runCompile(current);
		}, 900);

		return () => clearTimeout(timer);
	});

	function base64ToBytes(base64: string): Uint8Array {
		const binary = atob(base64);
		const bytes = new Uint8Array(binary.length);
		for (let index = 0; index < binary.length; index += 1) {
			bytes[index] = binary.charCodeAt(index);
		}
		return bytes;
	}

	async function runCompile(text: string) {
		const token = (compileToken += 1);
		compiling = true;

		try {
			const response = await fetch('/api/latex/compile', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ source: text })
			});
			const body = (await response.json()) as CompileResponse;

			if (token !== compileToken) return;

			if (body.ok) {
				pageCount = body.pageCount;
				pdfData = base64ToBytes(body.pdf);
				compileErrors = [];
			} else {
				compileErrors = body.errors;
				pageCount = body.pageCount ?? null;
				pdfData = null;
			}
		} catch {
			if (token !== compileToken) return;
			compileErrors = [{ line: null, message: 'Could not reach the compile service.' }];
		} finally {
			if (token === compileToken) compiling = false;
		}
	}

	function downloadPdf() {
		if (!pdfData) return;

		const blob = new Blob([pdfData as BlobPart], { type: 'application/pdf' });
		const url = URL.createObjectURL(blob);
		const anchor = document.createElement('a');

		anchor.href = url;
		anchor.download = `${versionName.replace(/[^a-z0-9-_ ]/gi, '').trim() || 'resume'}.pdf`;
		anchor.click();
		URL.revokeObjectURL(url);
	}

	function formatDate(value: string) {
		return new Intl.DateTimeFormat('en-IN', {
			day: '2-digit',
			month: 'short',
			year: 'numeric'
		}).format(new Date(value));
	}
</script>

<svelte:head>
	<title>Resume · Trakob</title>
</svelte:head>

<section class="max-w-3xl">
	<p class="text-xs font-medium tracking-[0.2em] text-neutral-500 uppercase">Resume studio</p>
	<h1 class="mt-3 text-3xl font-semibold tracking-tight">One page, rendered from facts.</h1>
	<p class="mt-3 text-sm text-neutral-400">
		The template is generated from your profile and Work Log. Raw edits compile on the right. Every
		compile must stay within one page.
	</p>
</section>

{#if data.setupError}
	<div
		class="mt-8 rounded-md border border-amber-900/60 bg-amber-950/40 p-4 text-sm text-amber-100"
	>
		<p>{data.setupError}</p>
		<a class="mt-3 inline-block underline" href={resolve('/(app)/profile')}>
			Finish your profile first
		</a>
	</div>
{:else}
	{#if Object.keys(errors).length > 0}
		<div class="mt-6 rounded-md border border-rose-900/60 bg-rose-950/40 p-3 text-sm text-rose-200">
			<ul class="grid gap-1">
				{#each Object.entries(errors) as [field, message] (field)}
					<li><span class="font-medium">{field}</span>: {message}</li>
				{/each}
			</ul>
		</div>
	{/if}

	<div class="mt-6 flex flex-wrap items-end justify-between gap-4">
		<form method="POST" action="?/saveVersion" class="flex flex-wrap items-end gap-3">
			<label class="grid gap-1.5 text-sm">
				<span class="text-neutral-400">Version name</span>
				<input
					class="w-64 rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2"
					name="name"
					value={versionName}
					maxlength="160"
					required
				/>
			</label>
			<input type="hidden" name="source" value={source} />
			<button
				class="rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-200 transition-colors hover:border-neutral-500 disabled:opacity-50"
				disabled={compiling}
			>
				Save version
			</button>
		</form>

		<div class="flex items-center gap-3 text-sm text-neutral-400">
			<span>
				{compiling
					? 'Compiling…'
					: pageCount
						? `${pageCount} page${pageCount === 1 ? '' : 's'}`
						: 'Not compiled'}
			</span>
			<button
				type="button"
				class="rounded-md border border-neutral-800 px-3 py-2 text-neutral-300 transition-colors hover:border-neutral-700 hover:text-neutral-100 disabled:opacity-50"
				disabled={!pdfData}
				onclick={downloadPdf}
			>
				Download PDF
			</button>
		</div>
	</div>

	<div class="mt-4 grid gap-4 lg:grid-cols-2">
		<div class="h-[70vh] overflow-hidden rounded-lg border border-neutral-800">
			{#key editorKey}
				<LatexEditor value={source} onchange={(value: string) => (source = value)} />
			{/key}
		</div>
		<div class="h-[70vh]">
			<PdfPreview data={pdfData} />
		</div>
	</div>

	{#if compileErrors.length > 0}
		<div class="mt-4 rounded-md border border-rose-900/60 bg-rose-950/40 p-4 text-sm text-rose-200">
			<p class="font-medium">Compile errors</p>
			<ul class="mt-2 grid gap-1">
				{#each compileErrors as error, index (index)}
					<li>
						{#if error.line}
							<span class="font-mono text-rose-300">Line {error.line}</span>:
						{/if}
						{error.message}
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	<section class="mt-10">
		<h2 class="text-lg font-medium">Version history</h2>

		{#if data.versions.length === 0}
			<p class="mt-2 text-sm text-neutral-500">No saved versions yet.</p>
		{:else}
			<ul class="mt-4 divide-y divide-neutral-900 rounded-lg border border-neutral-800">
				{#each data.versions as version (version.id)}
					<li class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
						<div>
							<a
								class="font-medium hover:underline"
								href={resolve(`/(app)/resume?version=${version.id}`)}
								class:text-emerald-300={version.id === data.selected?.id}
							>
								{version.name}
							</a>
							<p class="text-xs text-neutral-500">
								{formatDate(version.createdAt)} · {version.pageCount ?? '—'} page{version.pageCount ===
								1
									? ''
									: 's'}
							</p>
						</div>
						<form method="POST" action="?/deleteVersion">
							<input type="hidden" name="id" value={version.id} />
							<button
								class="rounded-md border border-neutral-800 px-2.5 py-1 text-xs text-neutral-400 transition-colors hover:border-rose-900 hover:text-rose-300"
							>
								Delete
							</button>
						</form>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{/if}
