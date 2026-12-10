import { describe, expect, it } from 'vitest';

import { getDb } from '#lib/server/db/client.js';
import { seedDatabase } from '#lib/server/db/seed.js';
import { buildResumeData } from '#lib/server/latex/build.js';
import { renderResume } from '#lib/server/latex/render.js';
import {
	createResumeVersion,
	deleteResumeVersion,
	getResumeVersion,
	listResumeVersions
} from '#lib/server/db/queries/resume-versions.js';

async function versionInput(name = 'Base resume') {
	const data = await buildResumeData(getDb());
	return {
		name,
		data,
		latexSource: renderResume(data),
		pageCount: 1
	};
}

describe('resume versions', () => {
	it('creates, lists, loads, and deletes a version', async () => {
		const db = getDb();
		await seedDatabase(db);

		const created = await createResumeVersion(db, await versionInput());
		expect(created.id).toBeTruthy();
		expect(created.name).toBe('Base resume');
		expect(created.pageCount).toBe(1);
		expect(created.data.profile.fullName).toBe('Dushmanta Behera');
		expect(created.latexSource).toContain('\\documentclass');

		const listed = await listResumeVersions(db);
		expect(listed).toHaveLength(1);
		expect(listed[0]).toMatchObject({ id: created.id, name: 'Base resume', pageCount: 1 });

		const loaded = await getResumeVersion(db, created.id);
		expect(loaded?.data.employments).toHaveLength(5);
		expect(loaded?.latexSource).toBe(created.latexSource);

		await deleteResumeVersion(db, created.id);
		expect(await listResumeVersions(db)).toHaveLength(0);
	});

	it('links a version to the version it was based on', async () => {
		const db = getDb();
		await seedDatabase(db);

		const base = await createResumeVersion(db, await versionInput('Base'));
		const tailored = await createResumeVersion(db, {
			...(await versionInput('Tailored')),
			basedOnVersionId: base.id,
			matchScore: 82,
			matchedKeywords: ['TypeScript', 'Postgres'],
			gaps: ['Kubernetes']
		});

		expect(tailored.basedOnVersionId).toBe(base.id);
		expect(tailored.matchScore).toBe(82);
		expect(tailored.matchedKeywords).toEqual(['TypeScript', 'Postgres']);
		expect(tailored.gaps).toEqual(['Kubernetes']);
	});

	it('returns the newest version first', async () => {
		const db = getDb();
		await seedDatabase(db);

		await createResumeVersion(db, await versionInput('First'));
		await createResumeVersion(db, await versionInput('Second'));

		expect((await listResumeVersions(db)).map((version) => version.name)).toEqual([
			'Second',
			'First'
		]);
	});

	it('rejects an invalid version input', async () => {
		await expect(
			createResumeVersion(getDb(), {
				name: '',
				data: { profile: { fullName: '' } },
				latexSource: ''
			})
		).rejects.toThrow();
	});
});
