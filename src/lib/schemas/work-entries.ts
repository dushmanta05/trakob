import { z } from 'zod';

export const bulletVariantInputSchema = z.object({
	label: z.string().trim().min(1).max(80),
	text: z.string().trim().min(1).max(2000),
	approved: z.boolean().default(false),
	sortOrder: z.coerce.number().int().min(0).default(0)
});

export const workEntryInputSchema = z.object({
	employmentId: z.uuid(),
	title: z.string().trim().min(1).max(160),
	description: z.string().trim().min(1).max(4000),
	impact: z.preprocess(
		(value) => (value === '' ? undefined : value),
		z.string().trim().max(1000).optional()
	),
	originalBullet: z.preprocess(
		(value) => (value === '' ? undefined : value),
		z.string().trim().max(2000).optional()
	),
	categories: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
	includeInResume: z.boolean().default(true),
	pinned: z.boolean().default(false),
	sortOrder: z.coerce.number().int().min(0).default(0),
	skillIds: z.array(z.uuid()).default([]),
	variants: z.array(bulletVariantInputSchema).default([])
});

export type BulletVariantInput = z.infer<typeof bulletVariantInputSchema>;
export type WorkEntryInput = z.infer<typeof workEntryInputSchema>;
