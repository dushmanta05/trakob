import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const MAX_SOURCE_BYTES = 512 * 1024;
const DEFAULT_TECHNICAL_TIMEOUT_MS = 30_000;

export type CompileError = {
	line: number | null;
	message: string;
};

export type CompileOutcome =
	{ ok: true; pageCount: number; pdf: Buffer } | { ok: false; errors: CompileError[] };

export type CompileSettings = {
	tectonicPath?: string;
	pdfinfoPath?: string;
	timeoutMs?: number;
};

export type CompileFunction = (source: string) => Promise<CompileOutcome>;

export type LatexServerOptions = {
	compile?: CompileFunction;
};

class HttpError extends Error {
	readonly status: number;

	constructor(status: number, message: string) {
		super(message);
		this.status = status;
		this.name = 'HttpError';
	}
}

export function parseTectonicErrors(output: string): CompileError[] {
	const errors: CompileError[] = [];
	const seen = new Set<string>();
	let pendingLatexMessage: string | null = null;

	const add = (line: number | null, message: string) => {
		const key = `${line}:${message}`;
		if (seen.has(key)) return;
		seen.add(key);
		errors.push({ line, message });
	};

	for (const rawLine of output.split(/\r?\n/)) {
		const line = rawLine.trimEnd();

		const wrapper = line.match(/^(?:error:\s*)?([^\s:]+\.tex):(\d+):\s*(.+)$/);
		if (wrapper) {
			add(Number(wrapper[2]), wrapper[3].trim());
			continue;
		}

		if (line.startsWith('!')) {
			pendingLatexMessage = line.slice(1).trim();
			continue;
		}

		const lineMarker = line.match(/^l\.(\d+)\s/);
		if (lineMarker && pendingLatexMessage) {
			add(Number(lineMarker[1]), pendingLatexMessage);
			pendingLatexMessage = null;
			continue;
		}

		if (line.startsWith('error:')) {
			const message = line.slice('error:'.length).trim();
			if (
				message &&
				!/something bad happened|the XeTeX engine|halted on potentially-recoverable/.test(message)
			) {
				add(null, message);
			}
		}
	}

	return errors;
}

export function parsePdfPageCount(output: string): number | null {
	const match = output.match(/^Pages:\s+(\d+)\s*$/m);
	return match ? Number(match[1]) : null;
}

function runCommand(
	command: string,
	args: string[],
	options: { cwd?: string; timeoutMs?: number }
): Promise<{ stdout: string; stderr: string }> {
	return new Promise((resolve, reject) => {
		execFile(
			command,
			args,
			{
				cwd: options.cwd,
				timeout: options.timeoutMs,
				killSignal: 'SIGKILL',
				maxBuffer: 8 * 1024 * 1024,
				env: { ...process.env, TECTONIC_UNTRUSTED_MODE: '1' }
			},
			(error, stdout, stderr) => {
				if (error) {
					const failure = error as Error & { stdout?: string; stderr?: string };
					reject(Object.assign(failure, { stdout, stderr }));
					return;
				}
				resolve({ stdout, stderr });
			}
		);
	});
}

export async function compileSource(
	source: string,
	settings: CompileSettings = {}
): Promise<CompileOutcome> {
	if (source.trim().length === 0) {
		throw new Error('LaTeX source is required');
	}

	const workDirectory = await mkdtemp(join(tmpdir(), 'trakob-latex-'));
	const sourcePath = join(workDirectory, 'document.tex');
	const pdfPath = join(workDirectory, 'document.pdf');
	const timeoutMs = settings.timeoutMs ?? DEFAULT_TECHNICAL_TIMEOUT_MS;

	try {
		await writeFile(sourcePath, source, 'utf8');

		try {
			await runCommand(
				settings.tectonicPath ?? 'tectonic',
				['--untrusted', '--only-cached', '-o', workDirectory, sourcePath],
				{ cwd: workDirectory, timeoutMs }
			);
		} catch (error) {
			const failure = error as {
				killed?: boolean;
				signal?: string;
				stdout?: string;
				stderr?: string;
			};
			if (failure.killed || failure.signal === 'SIGKILL') {
				return {
					ok: false,
					errors: [{ line: null, message: `Compilation timed out after ${timeoutMs}ms` }]
				};
			}

			const output = `${failure.stdout ?? ''}\n${failure.stderr ?? ''}`;
			const errors = parseTectonicErrors(output);
			if (errors.length > 0) {
				return { ok: false, errors };
			}

			const fallback = output
				.split(/\r?\n/)
				.map((line) => line.trim())
				.filter(Boolean)
				.at(-1);

			return {
				ok: false,
				errors: [{ line: null, message: fallback ?? 'LaTeX compilation failed.' }]
			};
		}

		let pageCount: number;
		try {
			const { stdout } = await runCommand(settings.pdfinfoPath ?? 'pdfinfo', [pdfPath], {
				timeoutMs: 10_000
			});
			const parsed = parsePdfPageCount(stdout);
			if (parsed === null) throw new Error('Pages not found');
			pageCount = parsed;
		} catch {
			return {
				ok: false,
				errors: [{ line: null, message: 'Could not read the generated PDF.' }]
			};
		}

		return { ok: true, pageCount, pdf: await readFile(pdfPath) };
	} finally {
		await rm(workDirectory, { recursive: true, force: true });
	}
}

function sendJson(response: ServerResponse, status: number, body: unknown) {
	response.writeHead(status, { 'content-type': 'application/json' });
	response.end(JSON.stringify(body));
}

function readJsonBody(request: IncomingMessage, limit: number): Promise<unknown> {
	return new Promise((resolve, reject) => {
		const chunks: Buffer[] = [];
		let size = 0;
		let tooLarge = false;

		request.on('data', (chunk: Buffer) => {
			size += chunk.length;
			if (size > limit) {
				tooLarge = true;
				return;
			}
			chunks.push(chunk);
		});

		request.on('end', () => {
			if (tooLarge) {
				reject(new HttpError(413, 'Request body is too large.'));
				return;
			}

			try {
				resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
			} catch {
				reject(new HttpError(400, 'Request body must be valid JSON.'));
			}
		});

		request.on('error', reject);
	});
}

async function handleCompile(
	request: IncomingMessage,
	response: ServerResponse,
	compile: CompileFunction
) {
	const body = await readJsonBody(request, MAX_SOURCE_BYTES + 4096);
	const source = (body as { source?: unknown } | null)?.source;

	if (typeof source !== 'string' || source.trim().length === 0) {
		throw new HttpError(400, 'A non-empty LaTeX source is required.');
	}

	if (Buffer.byteLength(source, 'utf8') > MAX_SOURCE_BYTES) {
		throw new HttpError(413, 'LaTeX source is too large.');
	}

	const outcome = await compile(source);

	if (outcome.ok) {
		sendJson(response, 200, {
			ok: true,
			pageCount: outcome.pageCount,
			pdf: outcome.pdf.toString('base64')
		});
		return;
	}

	sendJson(response, 422, { ok: false, errors: outcome.errors });
}

function handleRequest(
	request: IncomingMessage,
	response: ServerResponse,
	compile: CompileFunction
) {
	if (request.method === 'GET' && request.url === '/health') {
		sendJson(response, 200, { status: 'ok', service: 'latex' });
		return;
	}

	if (request.method === 'POST' && request.url === '/compile') {
		void handleCompile(request, response, compile).catch((error: unknown) => {
			if (error instanceof HttpError) {
				sendJson(response, error.status, { error: 'invalid_request', message: error.message });
				return;
			}

			sendJson(response, 500, { error: 'internal_error', message: 'LaTeX compilation failed.' });
		});
		return;
	}

	sendJson(response, 404, { error: 'not_found' });
}

export function createLatexServer(options: LatexServerOptions = {}): Server {
	const compile = options.compile ?? ((source: string) => compileSource(source));

	return createServer((request, response) => {
		handleRequest(request, response, compile);
	});
}

export function startLatexServer(): Server {
	const port = Number(process.env.LATEX_PORT ?? 8080);
	const host = process.env.HOST ?? '0.0.0.0';
	const server = createLatexServer();

	server.listen(port, host, () => {
		console.log(`latex service listening on http://${host}:${port}`);
	});

	return server;
}

const entrypoint = process.argv[1];

if (entrypoint && import.meta.url === pathToFileURL(entrypoint).href) {
	startLatexServer();
}
