import { and, asc, eq, inArray, type SQL } from 'drizzle-orm';

import type { BulletVariantInput, WorkEntryInput } from '../../../schemas/work-entries.js';
import type { Database } from '../client.js';
import {
	bulletVariants,
	skills,
	workEntries,
	workEntrySkills,
	type BulletVariant,
	type Skill,
	type WorkEntry
} from '../schema.js';

export type WorkEntryWithDetails = WorkEntry & {
	skills: Skill[];
	variants: BulletVariant[];
};

export type WorkEntryFilters = {
	includeInResume?: boolean;
	pinned?: boolean;
	employmentId?: string;
};

async function hydrateEntries(db: Database, entries: WorkEntry[]): Promise<WorkEntryWithDetails[]> {
	if (entries.length === 0) return [];

	const ids = entries.map((entry) => entry.id);
	const skillRows = await db
		.select({ workEntryId: workEntrySkills.workEntryId, skill: skills })
		.from(workEntrySkills)
		.innerJoin(skills, eq(workEntrySkills.skillId, skills.id))
		.where(inArray(workEntrySkills.workEntryId, ids));
	const variantRows = await db
		.select()
		.from(bulletVariants)
		.where(inArray(bulletVariants.workEntryId, ids))
		.orderBy(asc(bulletVariants.sortOrder), asc(bulletVariants.createdAt));

	const skillsByEntry = new Map<string, Skill[]>();
	const variantsByEntry = new Map<string, BulletVariant[]>();

	for (const row of skillRows) {
		const list = skillsByEntry.get(row.workEntryId) ?? [];
		list.push(row.skill);
		skillsByEntry.set(row.workEntryId, list);
	}

	for (const variant of variantRows) {
		const list = variantsByEntry.get(variant.workEntryId) ?? [];
		list.push(variant);
		variantsByEntry.set(variant.workEntryId, list);
	}

	return entries.map((entry) => ({
		...entry,
		skills: skillsByEntry.get(entry.id) ?? [],
		variants: variantsByEntry.get(entry.id) ?? []
	}));
}

export async function listWorkEntries(
	db: Database,
	filters: WorkEntryFilters = {}
): Promise<WorkEntryWithDetails[]> {
	const conditions: SQL[] = [];

	if (filters.includeInResume !== undefined) {
		conditions.push(eq(workEntries.includeInResume, filters.includeInResume));
	}
	if (filters.pinned !== undefined) {
		conditions.push(eq(workEntries.pinned, filters.pinned));
	}
	if (filters.employmentId) {
		conditions.push(eq(workEntries.employmentId, filters.employmentId));
	}

	const entries = await db
		.select()
		.from(workEntries)
		.where(conditions.length > 0 ? and(...conditions) : undefined)
		.orderBy(asc(workEntries.sortOrder), asc(workEntries.createdAt));

	return hydrateEntries(db, entries);
}

export async function getWorkEntry(db: Database, id: string): Promise<WorkEntryWithDetails | null> {
	const [entry] = await db.select().from(workEntries).where(eq(workEntries.id, id)).limit(1);
	if (!entry) return null;

	const [hydrated] = await hydrateEntries(db, [entry]);
	return hydrated ?? null;
}

export async function createWorkEntry(
	db: Database,
	input: WorkEntryInput
): Promise<WorkEntryWithDetails> {
	const id = await db.transaction(async (tx) => {
		const [entry] = await tx
			.insert(workEntries)
			.values({
				employmentId: input.employmentId,
				title: input.title,
				description: input.description,
				impact: input.impact,
				originalBullet: input.originalBullet,
				categories: input.categories,
				includeInResume: input.includeInResume,
				pinned: input.pinned,
				sortOrder: input.sortOrder
			})
			.returning();

		if (input.skillIds.length > 0) {
			await tx
				.insert(workEntrySkills)
				.values(
					[...new Set(input.skillIds)].map((skillId) => ({ workEntryId: entry.id, skillId }))
				);
		}

		if (input.variants.length > 0) {
			await tx.insert(bulletVariants).values(
				input.variants.map((variant) => ({
					workEntryId: entry.id,
					label: variant.label,
					text: variant.text,
					approved: variant.approved,
					sortOrder: variant.sortOrder
				}))
			);
		}

		return entry.id;
	});

	const created = await getWorkEntry(db, id);
	if (!created) throw new Error('Work entry was created but could not be loaded');
	return created;
}

export async function updateWorkEntry(
	db: Database,
	id: string,
	input: WorkEntryInput
): Promise<WorkEntryWithDetails | null> {
	await db.transaction(async (tx) => {
		const [updated] = await tx
			.update(workEntries)
			.set({
				employmentId: input.employmentId,
				title: input.title,
				description: input.description,
				impact: input.impact,
				originalBullet: input.originalBullet,
				categories: input.categories,
				includeInResume: input.includeInResume,
				pinned: input.pinned,
				sortOrder: input.sortOrder
			})
			.where(eq(workEntries.id, id))
			.returning();

		if (!updated) return;

		await tx.delete(workEntrySkills).where(eq(workEntrySkills.workEntryId, id));

		if (input.skillIds.length > 0) {
			await tx
				.insert(workEntrySkills)
				.values([...new Set(input.skillIds)].map((skillId) => ({ workEntryId: id, skillId })));
		}
	});

	return getWorkEntry(db, id);
}

export async function deleteWorkEntry(db: Database, id: string): Promise<void> {
	await db.delete(workEntries).where(eq(workEntries.id, id));
}

export async function addBulletVariant(
	db: Database,
	workEntryId: string,
	input: BulletVariantInput
): Promise<BulletVariant> {
	const [created] = await db
		.insert(bulletVariants)
		.values({
			workEntryId,
			label: input.label,
			text: input.text,
			approved: input.approved,
			sortOrder: input.sortOrder
		})
		.returning();
	return created;
}

export async function updateBulletVariant(
	db: Database,
	id: string,
	input: Partial<BulletVariantInput>
): Promise<BulletVariant | undefined> {
	const [updated] = await db
		.update(bulletVariants)
		.set(input)
		.where(eq(bulletVariants.id, id))
		.returning();
	return updated;
}

export async function deleteBulletVariant(db: Database, id: string): Promise<void> {
	await db.delete(bulletVariants).where(eq(bulletVariants.id, id));
}
