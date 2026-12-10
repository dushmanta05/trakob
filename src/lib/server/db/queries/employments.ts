import { asc, desc, eq } from 'drizzle-orm';

import type { EmploymentInput } from '../../../schemas/employments.js';
import type { Database } from '../client.js';
import { employments, type Employment } from '../schema.js';

export async function listEmployments(db: Database): Promise<Employment[]> {
	return db
		.select()
		.from(employments)
		.orderBy(asc(employments.sortOrder), desc(employments.startDate));
}

export async function createEmployment(db: Database, input: EmploymentInput): Promise<Employment> {
	const [created] = await db.insert(employments).values(input).returning();
	return created;
}

export async function updateEmployment(
	db: Database,
	id: string,
	input: EmploymentInput
): Promise<Employment | undefined> {
	const [updated] = await db
		.update(employments)
		.set(input)
		.where(eq(employments.id, id))
		.returning();
	return updated;
}

export async function deleteEmployment(db: Database, id: string): Promise<void> {
	await db.delete(employments).where(eq(employments.id, id));
}
