import { z } from 'zod';

const optionalUrl = z.preprocess((value) => (value === '' ? undefined : value), z.url().optional());
const optionalEmail = z.preprocess(
	(value) => (value === '' ? undefined : value),
	z.email().optional()
);
const optionalText = z.preprocess(
	(value) => (value === '' ? undefined : value),
	z.string().trim().optional()
);

export const educationItemSchema = z.object({
	institution: z.string().trim().min(1),
	location: optionalText,
	degree: z.string().trim().min(1),
	startYear: z.coerce.number().int().min(1900).max(2100),
	endYear: z.coerce.number().int().min(1900).max(2100)
});

export const otherActivitySchema = z.object({
	label: z.string().trim().min(1),
	description: z.string().trim().min(1),
	url: optionalUrl
});

export const profileInputSchema = z.object({
	fullName: z.string().trim().min(1).max(120),
	phone: optionalText,
	email: optionalEmail,
	githubUrl: optionalUrl,
	linkedinUrl: optionalUrl,
	portfolioUrl: optionalUrl,
	location: optionalText,
	education: z.array(educationItemSchema).default([]),
	otherActivities: z.array(otherActivitySchema).default([])
});

export type EducationItem = z.infer<typeof educationItemSchema>;
export type OtherActivity = z.infer<typeof otherActivitySchema>;
export type ProfileInput = z.infer<typeof profileInputSchema>;
