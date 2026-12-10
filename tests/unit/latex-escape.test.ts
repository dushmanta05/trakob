import { describe, expect, it } from 'vitest';

import { escapeLatex, escapeLatexUrl } from '#lib/server/latex/escape.js';

describe('escapeLatex', () => {
	it('returns an empty string for empty input', () => {
		expect(escapeLatex('')).toBe('');
	});

	it('escapes every LaTeX special character', () => {
		expect(escapeLatex('&')).toBe('\\&');
		expect(escapeLatex('%')).toBe('\\%');
		expect(escapeLatex('$')).toBe('\\$');
		expect(escapeLatex('#')).toBe('\\#');
		expect(escapeLatex('_')).toBe('\\_');
		expect(escapeLatex('{')).toBe('\\{');
		expect(escapeLatex('}')).toBe('\\}');
		expect(escapeLatex('~')).toBe('\\textasciitilde{}');
		expect(escapeLatex('^')).toBe('\\textasciicircum{}');
		expect(escapeLatex('\\')).toBe('\\textbackslash{}');
	});

	it('escapes a full special-character string without double escaping', () => {
		expect(escapeLatex('a & b % c $ d # e _ f { g } h ~ i ^ j \\ k')).toBe(
			'a \\& b \\% c \\$ d \\# e \\_ f \\{ g \\} h \\textasciitilde{} i \\textasciicircum{} j \\textbackslash{} k'
		);
	});

	it('neutralizes LaTeX injection attempts', () => {
		const escaped = escapeLatex('\\input{/etc/passwd} \\href{javascript:alert(1)}{x}');

		expect(escaped).not.toContain('\\input');
		expect(escaped).not.toContain('\\href');
		expect(escaped).toContain('\\textbackslash{}input\\{/etc/passwd\\}');
		expect(escaped).toContain('\\textbackslash{}href\\{javascript:alert(1)\\}\\{x\\}');
	});

	it('normalizes newlines to a single space', () => {
		expect(escapeLatex('line one\nline two')).toBe('line one line two');
		expect(escapeLatex('line one\r\nline two')).toBe('line one line two');
		expect(escapeLatex('line one\rline two')).toBe('line one line two');
		expect(escapeLatex('line one\n\nline two')).toBe('line one line two');
	});

	it('maps typographic Unicode to LaTeX-safe output', () => {
		expect(escapeLatex('75–80%')).toBe('75--80\\%');
		expect(escapeLatex('a — b')).toBe('a --- b');
		expect(escapeLatex('“quoted” and ‘single’')).toBe("``quoted'' and `single'");
		expect(escapeLatex('wait…')).toBe('wait\\ldots{}');
		expect(escapeLatex('a\u00a0b')).toBe('a~b');
	});

	it('keeps other Unicode letters intact', () => {
		expect(escapeLatex('café · naïve')).toBe('café · naïve');
	});

	it('composes with dollar signs in metrics', () => {
		expect(escapeLatex('$5M and 50%')).toBe('\\$5M and 50\\%');
	});
});

describe('escapeLatexUrl', () => {
	it('leaves a plain URL unchanged', () => {
		expect(escapeLatexUrl('https://dushmanta.dev/blog')).toBe('https://dushmanta.dev/blog');
	});

	it('escapes characters that break href arguments', () => {
		expect(escapeLatexUrl('https://example.com/a_b?x=1&y=2#frag')).toBe(
			'https://example.com/a\\_b?x=1\\&y=2\\#frag'
		);
		expect(escapeLatexUrl('https://example.com/100%')).toBe('https://example.com/100\\%');
	});
});
