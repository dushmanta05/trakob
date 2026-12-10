import { z } from 'zod';

export const skillInputSchema = z.object({
	name: z.string().trim().min(1).max(100),
	groupName: z.string().trim().min(1).max(100),
	aliases: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
	isPrimary: z.boolean().default(false),
	includeInResume: z.boolean().default(true),
	sortOrder: z.coerce.number().int().min(0).default(0)
});

export type SkillInput = z.infer<typeof skillInputSchema>;
