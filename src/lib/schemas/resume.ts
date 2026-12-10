import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

export const resumeProfileSchema = z.object({
	fullName: z.string().trim().min(1).max(120),
	phone: z.string().trim().optional(),
	email: z.string().trim().optional(),
	githubUrl: z.string().trim().optional(),
	linkedinUrl: z.string().trim().optional(),
	portfolioUrl: z.string().trim().optional(),
	location: z.string().trim().optional()
});

export const resumeBulletSchema = z.object({
	entryId: z.uuid(),
	text: z.string().trim().min(1),
	techUsed: z.array(z.string().trim().min(1)).default([])
});

export const resumeEmploymentSchema = z.object({
	employmentId: z.uuid(),
	company: z.string().trim().min(1),
	title: z.string().trim().min(1),
	startDate: isoDate,
	endDate: isoDate.nullable().default(null),
	bullets: z.array(resumeBulletSchema).default([])
});

export const resumeSkillGroupSchema = z.object({
	group: z.string().trim().min(1),
	skills: z.array(z.string().trim().min(1)).min(1)
});

export const resumeActivitySchema = z.object({
	label: z.string().trim().min(1),
	description: z.string().trim().min(1),
	url: z.string().trim().optional()
});

export const resumeEducationSchema = z.object({
	institution: z.string().trim().min(1),
	location: z.string().trim().optional(),
	degree: z.string().trim().min(1),
	startYear: z.number().int().min(1900).max(2100),
	endYear: z.number().int().min(1900).max(2100)
});

export const resumeValidationSchema = z.object({
	ok: z.boolean(),
	issues: z.array(z.string()).default([])
});

export const resumeDataSchema = z.object({
	profile: resumeProfileSchema,
	employments: z.array(resumeEmploymentSchema).default([]),
	skills: z.array(resumeSkillGroupSchema).default([]),
	activities: z.array(resumeActivitySchema).default([]),
	education: z.array(resumeEducationSchema).default([]),
	validation: resumeValidationSchema.default({ ok: true, issues: [] })
});

export type ResumeProfile = z.infer<typeof resumeProfileSchema>;
export type ResumeBullet = z.infer<typeof resumeBulletSchema>;
export type ResumeEmployment = z.infer<typeof resumeEmploymentSchema>;
export type ResumeSkillGroup = z.infer<typeof resumeSkillGroupSchema>;
export type ResumeActivity = z.infer<typeof resumeActivitySchema>;
export type ResumeEducation = z.infer<typeof resumeEducationSchema>;
export type ResumeValidation = z.infer<typeof resumeValidationSchema>;
export type ResumeData = z.infer<typeof resumeDataSchema>;
