import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
	LatexCompileError,
	LatexPageLimitError,
	compileResume,
	type PdfCache
} from '#lib/server/latex/compile.js';

class MemoryCache implements PdfCache {
	readonly values = new Map<string, string>();
	failReads = false;

	get(key: string) {
		if (this.failReads) return Promise.reject(new Error('cache down'));
		return Promise.resolve(this.values.get(key) ?? null);
	}

	set(key: string, value: string) {
		this.values.set(key, value);
		return Promise.resolve();
	}
}

function response(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'content-type': 'application/json' }
	});
}

function requestUrl(input: string | URL | Request): string {
	if (typeof input === 'string') return input;
	if (input instanceof URL) return input.href;
	return input.url;
}

function requestBody(init: RequestInit | undefined): unknown {
	return typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
}

const successBody = {
	ok: true,
	pageCount: 1,
	pdf: Buffer.from('%PDF-1.7 sample').toString('base64')
};

describe('compileResume', () => {
	it('posts the source and returns the PDF', async () => {
		const requests: { url: string; body: unknown }[] = [];
		const cache = new MemoryCache();

		const result = await compileResume('\\documentclass{article}', {
			serviceUrl: 'http://latex:8080',
			cache,
			fetchImpl: (url, init) => {
				requests.push({ url: requestUrl(url), body: requestBody(init) });
				return Promise.resolve(response(successBody));
			}
		});

		expect(result.pageCount).toBe(1);
		expect(result.pdf.toString()).toBe('%PDF-1.7 sample');
		expect(result.cached).toBe(false);
		expect(requests).toEqual([
			{ url: 'http://latex:8080/compile', body: { source: '\\documentclass{article}' } }
		]);
	});

	it('caches compiled PDFs by source hash', async () => {
		const cache = new MemoryCache();
		let calls = 0;
		const options = {
			serviceUrl: 'http://latex:8080',
			cache,
			fetchImpl: () => {
				calls += 1;
				return Promise.resolve(response(successBody));
			}
		};

		const first = await compileResume('\\documentclass{article}', options);
		const second = await compileResume('\\documentclass{article}', options);

		expect(calls).toBe(1);
		expect(first.cached).toBe(false);
		expect(second.cached).toBe(true);
		expect(second.pdf.toString()).toBe('%PDF-1.7 sample');

		const expectedKey = `latex:pdf:${createHash('sha256').update('\\documentclass{article}').digest('hex')}`;
		expect(cache.values.has(expectedKey)).toBe(true);
	});

	it('surfaces structured compile errors', async () => {
		await expect(
			compileResume('\\fail', {
				serviceUrl: 'http://latex:8080',
				cache: new MemoryCache(),
				fetchImpl: () =>
					Promise.resolve(
						response(
							{
								ok: false,
								errors: [{ line: 3, message: 'Undefined control sequence.' }]
							},
							422
						)
					)
			})
		).rejects.toMatchObject({
			name: 'LatexCompileError',
			errors: [{ line: 3, message: 'Undefined control sequence.' }]
		});
	});

	it('rejects a PDF over the page limit', async () => {
		const cache = new MemoryCache();

		const promise = compileResume('\\long', {
			serviceUrl: 'http://latex:8080',
			cache,
			pageLimit: 1,
			fetchImpl: () => Promise.resolve(response({ ...successBody, pageCount: 2 }))
		});

		await expect(promise).rejects.toBeInstanceOf(LatexPageLimitError);
		await expect(promise).rejects.toMatchObject({ pageCount: 2, pageLimit: 1 });
		expect(cache.values.size).toBe(0);
	});

	it('rejects an invalid service response', async () => {
		await expect(
			compileResume('\\documentclass{article}', {
				serviceUrl: 'http://latex:8080',
				cache: new MemoryCache(),
				fetchImpl: () => Promise.resolve(response({ ok: true, pageCount: 'one' }))
			})
		).rejects.toBeInstanceOf(LatexCompileError);
	});

	it('still compiles when the cache is unavailable', async () => {
		const cache = new MemoryCache();
		cache.failReads = true;

		const result = await compileResume('\\documentclass{article}', {
			serviceUrl: 'http://latex:8080',
			cache,
			fetchImpl: () => Promise.resolve(response(successBody))
		});

		expect(result.pdf.toString()).toBe('%PDF-1.7 sample');
	});
});
