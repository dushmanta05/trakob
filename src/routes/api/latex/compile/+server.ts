import {
	LatexCompileError,
	LatexPageLimitError,
	compileResume
} from '#lib/server/latex/compile.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request }) => {
	let body: unknown;

	try {
		body = await request.json();
	} catch {
		return Response.json({ error: 'invalid_request' }, { status: 400 });
	}

	const source = (body as { source?: unknown } | null)?.source;
	if (typeof source !== 'string' || source.trim().length === 0) {
		return Response.json({ error: 'source_required' }, { status: 400 });
	}

	try {
		const result = await compileResume(source);

		return Response.json({
			ok: true,
			pageCount: result.pageCount,
			cached: result.cached,
			pdf: result.pdf.toString('base64')
		});
	} catch (error) {
		if (error instanceof LatexPageLimitError) {
			return Response.json(
				{
					ok: false,
					pageCount: error.pageCount,
					errors: [{ line: null, message: error.message }]
				},
				{ status: 422 }
			);
		}

		if (error instanceof LatexCompileError) {
			return Response.json(
				{
					ok: false,
					errors: error.errors.length > 0 ? error.errors : [{ line: null, message: error.message }]
				},
				{ status: 422 }
			);
		}

		console.error('Resume compile request failed', error);
		return Response.json({ error: 'compile_failed' }, { status: 500 });
	}
};
