import { mkdtemp, readFile, rm, writeFile, chmod } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
	compileSource,
	createLatexServer,
	parsePdfPageCount,
	parseTectonicErrors,
	type CompileOutcome
} from '../../services/latex/src/server.js';

const temporaryDirectories: string[] = [];
const servers: ReturnType<typeof createLatexServer>[] = [];

async function temporaryDirectory(): Promise<string> {
	const directory = await mkdtemp(join(tmpdir(), 'trakob-latex-test-'));
	temporaryDirectories.push(directory);
	return directory;
}

async function executableScript(directory: string, body: string): Promise<string> {
	const path = join(directory, 'tectonic');
	await writeFile(path, `#!/bin/sh\n${body}\n`);
	await chmod(path, 0o755);
	return path;
}

async function listen(server: ReturnType<typeof createLatexServer>) {
	servers.push(server);
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	return (server.address() as AddressInfo).port;
}

afterEach(async () => {
	await Promise.all(
		servers.splice(0).map(
			(server) =>
				new Promise<void>((resolve, reject) => {
					server.close((error) => (error ? reject(error) : resolve()));
				})
		)
	);
	await Promise.all(
		temporaryDirectories
			.splice(0)
			.map((directory) => rm(directory, { recursive: true, force: true }))
	);
});

describe('parseTectonicErrors', () => {
	it('parses tectonic error lines with a file and line number', () => {
		const errors = parseTectonicErrors('error: resume.tex:12: Undefined control sequence.\n');

		expect(errors).toEqual([{ line: 12, message: 'Undefined control sequence.' }]);
	});

	it('parses LaTeX errors reported through the line marker', () => {
		const output = [
			"! LaTeX Error: File `missing.sty' not found.",
			'',
			'l.4 \\usepackage',
			'                {missing}'
		].join('\n');

		expect(parseTectonicErrors(output)).toEqual([
			{ line: 4, message: "LaTeX Error: File `missing.sty' not found." }
		]);
	});

	it('deduplicates the wrapper error and the transcript error', () => {
		const output = [
			'error: resume.tex:9: Undefined control sequence.',
			'! Undefined control sequence.',
			'l.9 \\badcommand',
			'error: something bad happened inside XeTeX; its output follows:'
		].join('\n');

		expect(parseTectonicErrors(output)).toEqual([
			{ line: 9, message: 'Undefined control sequence.' }
		]);
	});

	it('returns no errors for a clean log', () => {
		expect(parseTectonicErrors('note: Running TeX ...\nnote: Writing resume.pdf\n')).toEqual([]);
	});
});

describe('parsePdfPageCount', () => {
	it('reads the page count from pdfinfo output', () => {
		expect(parsePdfPageCount('Title: resume\nPages: 1\nPage size: 595.28 x 841.89 pts\n')).toBe(1);
	});

	it('returns null when pdfinfo fails', () => {
		expect(parsePdfPageCount('I/O Error: file not found')).toBeNull();
	});
});

describe('compileSource', () => {
	it('runs tectonic with the offline untrusted flags', async () => {
		const directory = await temporaryDirectory();
		const tectonicPath = await executableScript(
			directory,
			'printf "%s\\n" "$@" > "$(dirname "$0")/args.txt"\nexit 1'
		);

		const outcome = await compileSource('\\documentclass{article}', {
			tectonicPath,
			timeoutMs: 5000
		});

		expect(outcome.ok).toBe(false);

		const args = (await readFile(join(directory, 'args.txt'), 'utf8')).trim().split('\n');
		expect(args).toContain('--untrusted');
		expect(args).toContain('--only-cached');
		expect(args.at(-1)).toMatch(/document\.tex$/);
	});

	it('reports a timeout as a structured error', async () => {
		const directory = await temporaryDirectory();
		const tectonicPath = await executableScript(directory, 'sleep 10');

		const outcome = await compileSource('\\documentclass{article}', {
			tectonicPath,
			timeoutMs: 50
		});

		expect(outcome.ok).toBe(false);
		const message = outcome.ok ? '' : outcome.errors[0]?.message;
		expect(message).toMatch(/timed out/i);
	});

	it('rejects an empty source before starting tectonic', async () => {
		await expect(compileSource('   ', { timeoutMs: 100 })).rejects.toThrow(/source/i);
	});
});

describe('latex compile endpoint', () => {
	const fakeCompile = (source: string): Promise<CompileOutcome> => {
		if (source.includes('\\fail')) {
			return Promise.resolve({
				ok: false,
				errors: [{ line: 3, message: 'Undefined control sequence.' }]
			});
		}

		return Promise.resolve({ ok: true, pageCount: 1, pdf: Buffer.from('%PDF-1.7 fake') });
	};

	it('rejects a request without a source', async () => {
		const port = await listen(createLatexServer({ compile: fakeCompile }));
		const response = await fetch(`http://127.0.0.1:${port}/compile`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({})
		});

		expect(response.status).toBe(400);
	});

	it('rejects a source over the size limit', async () => {
		const port = await listen(createLatexServer({ compile: fakeCompile }));
		const response = await fetch(`http://127.0.0.1:${port}/compile`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ source: 'x'.repeat(600 * 1024) })
		});

		expect(response.status).toBe(413);
	});

	it('returns a base64 PDF and page count', async () => {
		const port = await listen(createLatexServer({ compile: fakeCompile }));
		const response = await fetch(`http://127.0.0.1:${port}/compile`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ source: '\\documentclass{article}' })
		});
		const body = (await response.json()) as { ok: boolean; pageCount: number; pdf: string };

		expect(response.status).toBe(200);
		expect(body).toMatchObject({ ok: true, pageCount: 1 });
		expect(Buffer.from(body.pdf, 'base64').toString()).toBe('%PDF-1.7 fake');
	});

	it('returns structured compile errors', async () => {
		const port = await listen(createLatexServer({ compile: fakeCompile }));
		const response = await fetch(`http://127.0.0.1:${port}/compile`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ source: '\\fail' })
		});
		const body = (await response.json()) as unknown;

		expect(response.status).toBe(422);
		expect(body).toEqual({
			ok: false,
			errors: [{ line: 3, message: 'Undefined control sequence.' }]
		});
	});
});
