<script lang="ts">
	import { basicSetup } from 'codemirror';
	import { StreamLanguage } from '@codemirror/language';
	import { stex } from '@codemirror/legacy-modes/mode/stex';
	import { EditorState } from '@codemirror/state';
	import { EditorView } from '@codemirror/view';
	import { onMount } from 'svelte';

	let {
		value,
		onchange
	}: {
		value: string;
		onchange: (value: string) => void;
	} = $props();

	let host: HTMLDivElement | undefined;

	const theme = EditorView.theme(
		{
			'&': {
				height: '100%',
				backgroundColor: '#0a0a0a',
				color: '#e5e5e5',
				fontSize: '12px'
			},
			'.cm-scroller': { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
			'.cm-content': { padding: '12px 0' },
			'.cm-gutters': {
				backgroundColor: '#0a0a0a',
				color: '#525252',
				border: 'none'
			},
			'.cm-activeLine': { backgroundColor: '#171717' },
			'.cm-activeLineGutter': { backgroundColor: '#171717' },
			'&.cm-focused': { outline: 'none' },
			'.cm-selectionBackground, ::selection': { backgroundColor: '#262626 !important' }
		},
		{ dark: true }
	);

	onMount(() => {
		if (!host) return;

		const view = new EditorView({
			parent: host,
			state: EditorState.create({
				doc: value,
				extensions: [
					basicSetup,
					StreamLanguage.define(stex),
					EditorView.lineWrapping,
					theme,
					EditorView.updateListener.of((update) => {
						if (update.docChanged) onchange(update.state.doc.toString());
					})
				]
			})
		});

		return () => view.destroy();
	});
</script>

<div bind:this={host} class="h-full overflow-hidden"></div>
