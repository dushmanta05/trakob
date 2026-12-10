<script lang="ts">
	import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

	let { data }: { data: Uint8Array | null } = $props();

	let canvas = $state<HTMLCanvasElement>();
	let error = $state<string | null>(null);
	let loading = $state(false);

	$effect(() => {
		const bytes = data;
		error = null;

		if (!bytes || !canvas) return;

		let cancelled = false;
		loading = true;

		void (async () => {
			try {
				const pdfjs = await import('pdfjs-dist');
				pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

				const pdfDocument = await pdfjs.getDocument({ data: new Uint8Array(bytes) }).promise;
				if (cancelled || !canvas) return;

				if (pdfDocument.numPages > 1) {
					throw new Error('The preview only renders a one-page PDF.');
				}

				const page = await pdfDocument.getPage(1);
				const unscaled = page.getViewport({ scale: 1 });
				const width = canvas.parentElement?.clientWidth || 700;
				const viewport = page.getViewport({ scale: width / unscaled.width });
				const pixelRatio = window.devicePixelRatio || 1;

				canvas.width = Math.floor(viewport.width * pixelRatio);
				canvas.height = Math.floor(viewport.height * pixelRatio);
				canvas.style.width = `${viewport.width}px`;
				canvas.style.height = `${viewport.height}px`;

				const context = canvas.getContext('2d');
				if (!context) throw new Error('Canvas rendering is not available.');

				context.scale(pixelRatio, pixelRatio);
				await page.render({ canvasContext: context, canvas, viewport }).promise;
			} catch (renderError) {
				if (cancelled) return;
				error = renderError instanceof Error ? renderError.message : 'Could not render the PDF.';
			} finally {
				if (!cancelled) loading = false;
			}
		})();

		return () => {
			cancelled = true;
		};
	});
</script>

<div class="relative h-full overflow-auto rounded-lg border border-neutral-800 bg-neutral-950 p-4">
	{#if loading}
		<p class="mb-3 text-xs text-neutral-500">Rendering PDF…</p>
	{/if}
	{#if error}
		<p class="rounded-md border border-rose-900/60 bg-rose-950/40 p-3 text-sm text-rose-200">
			{error}
		</p>
	{/if}
	{#if data}
		<canvas bind:this={canvas} class="mx-auto block max-w-full bg-white shadow-lg"></canvas>
	{:else if !error}
		<p class="py-16 text-center text-sm text-neutral-500">
			Compile the LaTeX source to see the preview.
		</p>
	{/if}
</div>
