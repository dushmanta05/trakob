import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const optionalText = z.preprocess(
	(value) => (value === '' ? undefined : value),
	z.string().trim().optional()
);

export const employmentInputSchema = z
	.object({
		company: z.string().trim().min(1).max(160),
		title: z.string().trim().min(1).max(160),
		startDate: isoDate,
		endDate: z.preprocess((value) => (value === '' ? undefined : value), isoDate.optional()),
		location: optionalText,
		sortOrder: z.coerce.number().int().min(0).default(0)
	})
	.refine((value) => !value.endDate || value.endDate >= value.startDate, {
		message: 'End date must be on or after the start date',
		path: ['endDate']
	});

export type EmploymentInput = z.infer<typeof employmentInputSchema>;
