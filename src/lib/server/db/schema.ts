import { relations, sql } from 'drizzle-orm';
import {
	boolean,
	date,
	doublePrecision,
	index,
	integer,
	jsonb,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uniqueIndex,
	uuid,
	type AnyPgColumn
} from 'drizzle-orm/pg-core';

import type { EducationItem, OtherActivity } from '../../schemas/profile.js';
import type { ResumeData } from '../../schemas/resume.js';

export const user = pgTable('user', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	email: text('email').notNull().unique(),
	emailVerified: boolean('email_verified').notNull().default(false),
	image: text('image'),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date())
});

export const session = pgTable(
	'session',
	{
		id: text('id').primaryKey(),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
		token: text('token').notNull().unique(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
		ipAddress: text('ip_address'),
		userAgent: text('user_agent'),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' })
	},
	(table) => [index('session_user_id_idx').on(table.userId)]
);

export const account = pgTable(
	'account',
	{
		id: text('id').primaryKey(),
		accountId: text('account_id').notNull(),
		providerId: text('provider_id').notNull(),
		userId: text('user_id')
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		accessToken: text('access_token'),
		refreshToken: text('refresh_token'),
		idToken: text('id_token'),
		accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
		refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
		scope: text('scope'),
		password: text('password'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date())
	},
	(table) => [index('account_user_id_idx').on(table.userId)]
);

export const verification = pgTable(
	'verification',
	{
		id: text('id').primaryKey(),
		identifier: text('identifier').notNull(),
		value: text('value').notNull(),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date())
	},
	(table) => [index('verification_identifier_idx').on(table.identifier)]
);

export const userRelations = relations(user, ({ many }) => ({
	sessions: many(session),
	accounts: many(account)
}));

export const sessionRelations = relations(session, ({ one }) => ({
	user: one(user, {
		fields: [session.userId],
		references: [user.id]
	})
}));

export const accountRelations = relations(account, ({ one }) => ({
	user: one(user, {
		fields: [account.userId],
		references: [user.id]
	})
}));

export const appSettings = pgTable('app_settings', {
	key: text('key').primaryKey(),
	value: jsonb('value').notNull().$type<unknown>(),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date())
});

export const apiTokens = pgTable('api_tokens', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: text('name').notNull(),
	tokenHash: text('token_hash').notNull().unique(),
	prefix: text('prefix').notNull(),
	scopes: text('scopes')
		.array()
		.notNull()
		.default(sql`'{}'::text[]`),
	lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
	revokedAt: timestamp('revoked_at', { withTimezone: true }),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const profile = pgTable('profile', {
	id: uuid('id').primaryKey().defaultRandom(),
	fullName: text('full_name').notNull(),
	phone: text('phone'),
	email: text('email'),
	githubUrl: text('github_url'),
	linkedinUrl: text('linkedin_url'),
	portfolioUrl: text('portfolio_url'),
	location: text('location'),
	education: jsonb('education')
		.$type<EducationItem[]>()
		.notNull()
		.default(sql`'[]'::jsonb`),
	otherActivities: jsonb('other_activities')
		.$type<OtherActivity[]>()
		.notNull()
		.default(sql`'[]'::jsonb`),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date())
});

export const skills = pgTable(
	'skills',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		name: text('name').notNull(),
		groupName: text('group_name').notNull(),
		aliases: text('aliases')
			.array()
			.notNull()
			.default(sql`'{}'::text[]`),
		isPrimary: boolean('is_primary').notNull().default(false),
		includeInResume: boolean('include_in_resume').notNull().default(true),
		sortOrder: integer('sort_order').notNull().default(0),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date())
	},
	(table) => [uniqueIndex('skills_name_lower_idx').on(sql`lower(${table.name})`)]
);

export const employments = pgTable('employments', {
	id: uuid('id').primaryKey().defaultRandom(),
	company: text('company').notNull(),
	title: text('title').notNull(),
	startDate: date('start_date', { mode: 'string' }).notNull(),
	endDate: date('end_date', { mode: 'string' }),
	location: text('location'),
	sortOrder: integer('sort_order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date())
});

export const workEntries = pgTable(
	'work_entries',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		employmentId: uuid('employment_id')
			.notNull()
			.references(() => employments.id, { onDelete: 'cascade' }),
		title: text('title').notNull(),
		description: text('description').notNull(),
		impact: text('impact'),
		originalBullet: text('original_bullet'),
		categories: text('categories')
			.array()
			.notNull()
			.default(sql`'{}'::text[]`),
		includeInResume: boolean('include_in_resume').notNull().default(true),
		pinned: boolean('pinned').notNull().default(false),
		sortOrder: integer('sort_order').notNull().default(0),
		embedding: doublePrecision('embedding').array(),
		embeddingModel: text('embedding_model'),
		embeddedAt: timestamp('embedded_at', { withTimezone: true }),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date())
	},
	(table) => [
		index('work_entries_include_idx').on(table.includeInResume),
		index('work_entries_pinned_idx').on(table.pinned),
		index('work_entries_employment_idx').on(table.employmentId)
	]
);

export const workEntrySkills = pgTable(
	'work_entry_skills',
	{
		workEntryId: uuid('work_entry_id')
			.notNull()
			.references(() => workEntries.id, { onDelete: 'cascade' }),
		skillId: uuid('skill_id')
			.notNull()
			.references(() => skills.id, { onDelete: 'cascade' })
	},
	(table) => [
		primaryKey({ columns: [table.workEntryId, table.skillId] }),
		index('work_entry_skills_skill_idx').on(table.skillId)
	]
);

export const bulletVariants = pgTable(
	'bullet_variants',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		workEntryId: uuid('work_entry_id')
			.notNull()
			.references(() => workEntries.id, { onDelete: 'cascade' }),
		label: text('label').notNull(),
		text: text('text').notNull(),
		approved: boolean('approved').notNull().default(false),
		sortOrder: integer('sort_order').notNull().default(0),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [index('bullet_variants_entry_idx').on(table.workEntryId)]
);

export type AppSetting = typeof appSettings.$inferSelect;
export type NewAppSetting = typeof appSettings.$inferInsert;
export type ApiToken = typeof apiTokens.$inferSelect;
export type NewApiToken = typeof apiTokens.$inferInsert;
export type Profile = typeof profile.$inferSelect;
export type NewProfile = typeof profile.$inferInsert;
export type Skill = typeof skills.$inferSelect;
export type NewSkill = typeof skills.$inferInsert;
export type Employment = typeof employments.$inferSelect;
export type NewEmployment = typeof employments.$inferInsert;
export type WorkEntry = typeof workEntries.$inferSelect;
export type NewWorkEntry = typeof workEntries.$inferInsert;
export type BulletVariant = typeof bulletVariants.$inferSelect;
export type NewBulletVariant = typeof bulletVariants.$inferInsert;

export const resumeTemplates = pgTable('resume_templates', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: text('name').notNull(),
	kind: text('kind').notNull().default('resume'),
	latexSource: text('latex_source').notNull(),
	isDefault: boolean('is_default').notNull().default(false),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const resumeVersions = pgTable(
	'resume_versions',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		name: text('name').notNull(),
		templateId: uuid('template_id').references(() => resumeTemplates.id, {
			onDelete: 'set null'
		}),
		data: jsonb('data').$type<ResumeData>().notNull(),
		latexSource: text('latex_source').notNull(),
		basedOnVersionId: uuid('based_on_version_id').references((): AnyPgColumn => resumeVersions.id, {
			onDelete: 'set null'
		}),
		changeSummary: jsonb('change_summary').$type<unknown>(),
		matchScore: integer('match_score'),
		matchedKeywords: text('matched_keywords')
			.array()
			.notNull()
			.default(sql`'{}'::text[]`),
		gaps: text('gaps')
			.array()
			.notNull()
			.default(sql`'{}'::text[]`),
		pageCount: integer('page_count'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
	},
	(table) => [
		index('resume_versions_created_idx').on(table.createdAt),
		index('resume_versions_based_on_idx').on(table.basedOnVersionId)
	]
);

export type ResumeTemplate = typeof resumeTemplates.$inferSelect;
export type NewResumeTemplate = typeof resumeTemplates.$inferInsert;
export type ResumeVersion = typeof resumeVersions.$inferSelect;
export type NewResumeVersion = typeof resumeVersions.$inferInsert;
