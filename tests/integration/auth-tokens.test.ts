import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { getDb } from '#lib/server/db/client.js';
import { apiTokens } from '#lib/server/db/schema.js';
import { createApiToken, verifyApiToken } from '#lib/server/auth/tokens.js';

describe('API token storage', () => {
	it('stores only a hash and verifies the raw token', async () => {
		const db = getDb();
		const created = await createApiToken(db, {
			name: 'browser extension',
			scopes: ['jobs:create']
		});

		const [row] = await db.select().from(apiTokens).where(eq(apiTokens.id, created.record.id));

		expect(row?.tokenHash).not.toBe(created.token);
		expect(row?.prefix).toBe(created.token.slice(0, 12));

		const verified = await verifyApiToken(db, created.token, 'jobs:create');

		expect(verified?.id).toBe(created.record.id);
		expect(verified?.lastUsedAt).toBeInstanceOf(Date);
	});

	it('rejects a token without the required scope', async () => {
		const db = getDb();
		const created = await createApiToken(db, { name: 'read only', scopes: ['jobs:read'] });

		expect(await verifyApiToken(db, created.token, 'jobs:create')).toBeNull();
	});

	it('rejects revoked and unknown tokens', async () => {
		const db = getDb();
		const created = await createApiToken(db, { name: 'revoked', scopes: ['jobs:create'] });

		await db
			.update(apiTokens)
			.set({ revokedAt: new Date() })
			.where(eq(apiTokens.id, created.record.id));

		expect(await verifyApiToken(db, created.token, 'jobs:create')).toBeNull();
		expect(await verifyApiToken(db, 'trakob_missing', 'jobs:create')).toBeNull();
	});
});
