import { desc, eq } from 'drizzle-orm';

import type { ResumeVersionInput } from '../../../schemas/resume-versions.js';
import { resumeVersionInputSchema } from '../../../schemas/resume-versions.js';
import type { Database } from '../client.js';
import { resumeVersions, type ResumeVersion } from '../schema.js';

export type ResumeVersionSummary = Pick<
	ResumeVersion,
	'id' | 'name' | 'pageCount' | 'matchScore' | 'basedOnVersionId' | 'createdAt'
>;

export async function createResumeVersion(
	db: Database,
	input: ResumeVersionInput
): Promise<ResumeVersion> {
	const parsed = resumeVersionInputSchema.parse(input);
	const [created] = await db
		.insert(resumeVersions)
		.values({
			name: parsed.name,
			templateId: parsed.templateId ?? null,
			data: parsed.data,
			latexSource: parsed.latexSource,
			basedOnVersionId: parsed.basedOnVersionId ?? null,
			changeSummary: parsed.changeSummary,
			matchScore: parsed.matchScore ?? null,
			matchedKeywords: parsed.matchedKeywords,
			gaps: parsed.gaps,
			pageCount: parsed.pageCount ?? null
		})
		.returning();

	return created;
}

export async function listResumeVersions(db: Database): Promise<ResumeVersionSummary[]> {
	return db
		.select({
			id: resumeVersions.id,
			name: resumeVersions.name,
			pageCount: resumeVersions.pageCount,
			matchScore: resumeVersions.matchScore,
			basedOnVersionId: resumeVersions.basedOnVersionId,
			createdAt: resumeVersions.createdAt
		})
		.from(resumeVersions)
		.orderBy(desc(resumeVersions.createdAt), desc(resumeVersions.id));
}

export async function getResumeVersion(db: Database, id: string): Promise<ResumeVersion | null> {
	const [version] = await db
		.select()
		.from(resumeVersions)
		.where(eq(resumeVersions.id, id))
		.limit(1);
	return version ?? null;
}

export async function deleteResumeVersion(db: Database, id: string): Promise<void> {
	await db.delete(resumeVersions).where(eq(resumeVersions.id, id));
}
