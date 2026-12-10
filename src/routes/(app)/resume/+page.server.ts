import { fail, redirect } from '@sveltejs/kit';
import { z } from 'zod';

import {
	createResumeVersion,
	deleteResumeVersion,
	getResumeVersion,
	listResumeVersions
} from '#lib/server/db/queries/resume-versions.js';
import { getDb } from '#lib/server/db/client.js';
import { buildResumeData, ResumeBuildError } from '#lib/server/latex/build.js';
import {
	LatexCompileError,
	LatexPageLimitError,
	compileResume
} from '#lib/server/latex/compile.js';
import { renderResume } from '#lib/server/latex/render.js';
import { formString } from '#lib/server/form-data.js';
import type { Actions, PageServerLoad } from './$types';

const uuid = z.uuid();

export const load: PageServerLoad = async ({ url }) => {
	const db = getDb();
	const versions = await listResumeVersions(db);
	const requestedId = url.searchParams.get('version');
	const selected =
		requestedId && uuid.safeParse(requestedId).success
			? await getResumeVersion(db, requestedId)
			: null;

	try {
		const source = selected?.latexSource ?? renderResume(await buildResumeData(db));

		return {
			source,
			setupError: null,
			selected: selected
				? {
						id: selected.id,
						name: selected.name,
						pageCount: selected.pageCount,
						createdAt: selected.createdAt.toISOString()
					}
				: null,
			versions: versions.map((version) => ({
				id: version.id,
				name: version.name,
				pageCount: version.pageCount,
				createdAt: version.createdAt.toISOString()
			}))
		};
	} catch (error) {
		if (!(error instanceof ResumeBuildError)) throw error;

		return {
			source: null,
			setupError: error.message,
			selected: null,
			versions: []
		};
	}
};

function compileFailureMessage(error: LatexCompileError): string {
	if (error.errors.length === 0) return error.message;

	return error.errors
		.map((issue) => (issue.line ? `Line ${issue.line}: ${issue.message}` : issue.message))
		.join(' ');
}

export const actions: Actions = {
	saveVersion: async ({ request }) => {
		const data = await request.formData();
		const name = formString(data, 'name');
		const source = formString(data, 'source');

		if (!name) {
			return fail(400, {
				action: 'saveVersion',
				errors: { name: 'A version name is required.' }
			});
		}

		if (!source) {
			return fail(400, {
				action: 'saveVersion',
				errors: { source: 'There is no LaTeX source to save.' }
			});
		}

		const db = getDb();

		try {
			const compiled = await compileResume(source, { pageLimit: 1 });
			const resumeData = await buildResumeData(db);
			const version = await createResumeVersion(db, {
				name,
				data: resumeData,
				latexSource: source,
				pageCount: compiled.pageCount
			});

			return redirect(303, `/resume?version=${version.id}`);
		} catch (error) {
			if (error instanceof LatexPageLimitError) {
				return fail(422, {
					action: 'saveVersion',
					errors: { form: error.message }
				});
			}

			if (error instanceof LatexCompileError) {
				return fail(422, {
					action: 'saveVersion',
					errors: { form: compileFailureMessage(error) }
				});
			}

			if (error instanceof ResumeBuildError) {
				return fail(400, {
					action: 'saveVersion',
					errors: { form: error.message }
				});
			}

			throw error;
		}
	},

	deleteVersion: async ({ request }) => {
		const data = await request.formData();
		const id = uuid.safeParse(formString(data, 'id'));

		if (!id.success) {
			return fail(400, {
				action: 'deleteVersion',
				errors: { id: 'Invalid version id.' }
			});
		}

		await deleteResumeVersion(getDb(), id.data);

		return redirect(303, '/resume');
	}
};
