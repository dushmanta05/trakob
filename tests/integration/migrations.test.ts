import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { getDb } from '#lib/server/db/client.js';
import { appSettings } from '#lib/server/db/schema.js';

describe('database migrations', () => {
	it('creates the app_settings table and stores jsonb values', async () => {
		const db = getDb();

		await db.insert(appSettings).values({
			key: 'retention',
			value: { suggestedJobsDays: 45 }
		});

		const [row] = await db.select().from(appSettings).where(eq(appSettings.key, 'retention'));

		expect(row?.value).toEqual({ suggestedJobsDays: 45 });
		expect(row?.createdAt).toBeInstanceOf(Date);
		expect(row?.updatedAt).toBeInstanceOf(Date);
	});

	it('enforces the primary key', async () => {
		const db = getDb();

		await db.insert(appSettings).values({ key: 'duplicate', value: { ok: true } });

		await expect(
			db.insert(appSettings).values({ key: 'duplicate', value: { ok: false } })
		).rejects.toThrow();
	});
});
