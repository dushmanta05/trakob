import { asc, eq } from 'drizzle-orm';

import type { ProfileInput } from '../../../schemas/profile.js';
import type { Database } from '../client.js';
import { profile } from '../schema.js';

export async function getProfile(db: Database) {
	const [row] = await db.select().from(profile).orderBy(asc(profile.createdAt)).limit(1);
	return row ?? null;
}

export async function saveProfile(db: Database, input: ProfileInput) {
	const existing = await getProfile(db);

	if (existing) {
		const [updated] = await db
			.update(profile)
			.set(input)
			.where(eq(profile.id, existing.id))
			.returning();
		return updated;
	}

	const [created] = await db.insert(profile).values(input).returning();
	return created;
}
