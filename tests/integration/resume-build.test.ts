import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { getDb } from '#lib/server/db/client.js';
import { seedDatabase } from '#lib/server/db/seed.js';
import { workEntries } from '#lib/server/db/schema.js';
import { buildResumeData, ResumeBuildError } from '#lib/server/latex/build.js';
import { renderResume } from '#lib/server/latex/render.js';

describe('buildResumeData', () => {
	it('builds the seeded resume in section order', async () => {
		const db = getDb();
		await seedDatabase(db);

		const data = await buildResumeData(db);
		const source = renderResume(data);

		expect(data.profile.fullName).toBe('Dushmanta Behera');
		expect(data.employments).toHaveLength(5);
		expect(data.employments.flatMap((employment) => employment.bullets)).toHaveLength(15);
		expect(data.skills.map((group) => group.group)).toEqual([
			'Languages',
			'Frameworks & Libraries',
			'Databases',
			'Tools & Platforms'
		]);
		expect(data.education).toHaveLength(1);
		expect(data.activities).toHaveLength(2);
		expect(data.validation).toEqual({ ok: true, issues: [] });

		expect(source.indexOf('\\section{WORK EXPERIENCE}')).toBeLessThan(
			source.indexOf('\\section{TECHNICAL SKILLS}')
		);
		expect(source).toContain('\\resumeCompany{HyScaler}{Aug 2025 -- Present}');
		expect(source).toContain('RAG microservice');
	});

	it('excludes entries hidden from the resume', async () => {
		const db = getDb();
		await seedDatabase(db);

		await db
			.update(workEntries)
			.set({ includeInResume: false })
			.where(eq(workEntries.title, 'RAG microservice'));

		const data = await buildResumeData(db);

		expect(data.employments.flatMap((employment) => employment.bullets)).toHaveLength(14);
	});

	it('fails clearly when no profile exists', async () => {
		await expect(buildResumeData(getDb())).rejects.toBeInstanceOf(ResumeBuildError);
	});
});
