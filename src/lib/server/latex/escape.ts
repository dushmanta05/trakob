const characterEscapes: Record<string, string> = {
	'\\': '\\textbackslash{}',
	'&': '\\&',
	'%': '\\%',
	$: '\\$',
	'#': '\\#',
	_: '\\_',
	'{': '\\{',
	'}': '\\}',
	'~': '\\textasciitilde{}',
	'^': '\\textasciicircum{}'
};

const unicodeEscapes: Record<string, string> = {
	'\u2013': '--',
	'\u2014': '---',
	'\u2018': '`',
	'\u2019': "'",
	'\u201c': '``',
	'\u201d': "''",
	'\u2026': '\\ldots{}',
	'\u00a0': '~',
	'\u200b': '',
	'\u200c': '',
	'\u200d': '',
	'\ufeff': ''
};

export function escapeLatex(value: string): string {
	const normalized = value.replace(/\r\n?/g, '\n').replace(/\n+/g, ' ');

	let escaped = '';
	for (const character of normalized) {
		escaped += unicodeEscapes[character] ?? characterEscapes[character] ?? character;
	}

	return escaped;
}

export function escapeLatexUrl(value: string): string {
	let escaped = '';
	for (const character of value) {
		if (character === '\\') {
			escaped += '%5C';
			continue;
		}
		escaped += characterEscapes[character] ?? character;
	}

	return escaped;
}
