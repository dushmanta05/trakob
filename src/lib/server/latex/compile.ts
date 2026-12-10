import { createHash } from 'node:crypto';

import { z } from 'zod';

import { getEnv } from '../env.js';
import { getRedis } from '../redis.js';

const MAX_SOURCE_BYTES = 512 * 1024;
const DEFAULT_PAGE_LIMIT = 1;
const DEFAULT_TIMEOUT_MS = 45_000;
const CACHE_TTL_SECONDS = 60 * 60 * 24 * 7;

const compileErrorSchema = z.object({
	line: z.number().int().nullable(),
	message: z.string().min(1)
});

const compileSuccessSchema = z.object({
	ok: z.literal(true),
	pageCount: z.number().int().positive(),
	pdf: z.string().min(1)
});

const compileFailureSchema = z.object({
	ok: z.literal(false),
	errors: z.array(compileErrorSchema).min(1)
});

const cachedPdfSchema = z.object({
	pageCount: z.number().int().positive(),
	pdf: z.string().min(1)
});

export type CompileError = z.infer<typeof compileErrorSchema>;
export type PdfCache = {
	get(key: string): Promise<string | null>;
	set(key: string, value: string): Promise<void>;
};

export type CompileResumeOptions = {
	serviceUrl?: string;
	pageLimit?: number;
	timeoutMs?: number;
	cache?: PdfCache;
	fetchImpl?: typeof fetch;
};

export type CompiledResume = {
	pageCount: number;
	pdf: Buffer;
	cached: boolean;
};

export class LatexCompileError extends Error {
	readonly errors: CompileError[];

	constructor(message: string, errors: CompileError[] = []) {
		super(message);
		this.name = 'LatexCompileError';
		this.errors = errors;
	}
}

export class LatexPageLimitError extends Error {
	readonly pageCount: number;
	readonly pageLimit: number;

	constructor(pageCount: number, pageLimit: number) {
		super(`Resume is ${pageCount} pages, but the limit is ${pageLimit}.`);
		this.name = 'LatexPageLimitError';
		this.pageCount = pageCount;
		this.pageLimit = pageLimit;
	}
}

const redisCache: PdfCache = {
	async get(key) {
		return getRedis().get(key);
	},
	async set(key, value) {
		await getRedis().set(key, value, 'EX', CACHE_TTL_SECONDS);
	}
};

function cacheKey(source: string): string {
	return `latex:pdf:${createHash('sha256').update(source).digest('hex')}`;
}

async function readCache(cache: PdfCache, key: string): Promise<CompiledResume | null> {
	try {
		const raw = await cache.get(key);
		if (!raw) return null;

		const parsed = cachedPdfSchema.safeParse(JSON.parse(raw));
		if (!parsed.success) return null;

		return {
			pageCount: parsed.data.pageCount,
			pdf: Buffer.from(parsed.data.pdf, 'base64'),
			cached: true
		};
	} catch {
		return null;
	}
}

async function writeCache(
	cache: PdfCache,
	key: string,
	pageCount: number,
	pdf: Buffer
): Promise<void> {
	try {
		await cache.set(key, JSON.stringify({ pageCount, pdf: pdf.toString('base64') }));
	} catch {
		// A cache outage must not fail an otherwise valid compile.
	}
}

export async function compileResume(
	source: string,
	options: CompileResumeOptions = {}
): Promise<CompiledResume> {
	if (source.trim().length === 0) {
		throw new LatexCompileError('LaTeX source is required.');
	}

	const sourceBytes = Buffer.byteLength(source, 'utf8');
	if (sourceBytes > MAX_SOURCE_BYTES) {
		throw new LatexCompileError('LaTeX source is too large.');
	}

	const pageLimit = options.pageLimit ?? DEFAULT_PAGE_LIMIT;
	const cache = options.cache ?? redisCache;
	const key = cacheKey(source);
	const cached = await readCache(cache, key);

	if (cached) {
		if (cached.pageCount > pageLimit) {
			throw new LatexPageLimitError(cached.pageCount, pageLimit);
		}
		return cached;
	}

	const serviceUrl = (options.serviceUrl ?? getEnv().LATEX_SERVICE_URL).replace(/\/$/, '');
	const fetchImpl = options.fetchImpl ?? fetch;

	let response: Response;
	try {
		response = await fetchImpl(`${serviceUrl}/compile`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ source }),
			signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS)
		});
	} catch (error) {
		throw new LatexCompileError(
			error instanceof Error
				? `LaTeX service request failed: ${error.message}`
				: 'LaTeX service request failed.'
		);
	}

	let body: unknown;
	try {
		body = await response.json();
	} catch {
		throw new LatexCompileError('LaTeX service returned an invalid response.');
	}

	if (response.status === 422) {
		const parsed = compileFailureSchema.safeParse(body);
		if (!parsed.success) {
			throw new LatexCompileError('LaTeX service returned an invalid error response.');
		}
		throw new LatexCompileError('LaTeX compilation failed.', parsed.data.errors);
	}

	if (!response.ok) {
		throw new LatexCompileError(`LaTeX service returned ${response.status}.`);
	}

	const parsed = compileSuccessSchema.safeParse(body);
	if (!parsed.success) {
		throw new LatexCompileError('LaTeX service returned an invalid response.');
	}

	if (parsed.data.pageCount > pageLimit) {
		throw new LatexPageLimitError(parsed.data.pageCount, pageLimit);
	}

	const pdf = Buffer.from(parsed.data.pdf, 'base64');
	await writeCache(cache, key, parsed.data.pageCount, pdf);

	return { pageCount: parsed.data.pageCount, pdf, cached: false };
}
