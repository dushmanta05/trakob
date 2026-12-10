import { z } from 'zod';

import { resumeDataSchema } from './resume.js';

export const resumeVersionInputSchema = z.object({
	name: z.string().trim().min(1).max(160),
	templateId: z.uuid().nullish(),
	data: resumeDataSchema,
	latexSource: z
		.string()
		.trim()
		.min(1)
		.max(512 * 1024),
	basedOnVersionId: z.uuid().nullish(),
	changeSummary: z.unknown().optional(),
	matchScore: z.number().int().min(0).max(100).nullish(),
	matchedKeywords: z.array(z.string().trim().min(1)).default([]),
	gaps: z.array(z.string().trim().min(1)).default([]),
	pageCount: z.number().int().positive().nullish()
});

export type ResumeVersionInput = z.input<typeof resumeVersionInputSchema>;
