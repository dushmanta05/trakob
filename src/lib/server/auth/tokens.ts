import { createHash, randomBytes } from 'node:crypto';

import { and, eq, isNull } from 'drizzle-orm';

import type { Database } from '../db/client.js';
import { apiTokens } from '../db/schema.js';

const TOKEN_PREFIX = 'trakob_';
const PREFIX_LENGTH = 12;

export type ApiTokenRecord = typeof apiTokens.$inferSelect;

export function hashApiToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

export function generateApiToken(): { token: string; hash: string; prefix: string } {
	const token = `${TOKEN_PREFIX}${randomBytes(32).toString('base64url')}`;

	return {
		token,
		hash: hashApiToken(token),
		prefix: token.slice(0, PREFIX_LENGTH)
	};
}

export async function createApiToken(
	db: Database,
	input: { name: string; scopes?: string[] }
): Promise<{ token: string; record: ApiTokenRecord }> {
	const generated = generateApiToken();

	const [record] = await db
		.insert(apiTokens)
		.values({
			name: input.name,
			tokenHash: generated.hash,
			prefix: generated.prefix,
			scopes: input.scopes ?? []
		})
		.returning();

	return { token: generated.token, record };
}

export async function verifyApiToken(
	db: Database,
	token: string,
	requiredScope?: string
): Promise<ApiTokenRecord | null> {
	const [record] = await db
		.select()
		.from(apiTokens)
		.where(and(eq(apiTokens.tokenHash, hashApiToken(token)), isNull(apiTokens.revokedAt)))
		.limit(1);

	if (!record) return null;
	if (requiredScope && !record.scopes.includes(requiredScope)) return null;

	const [updated] = await db
		.update(apiTokens)
		.set({ lastUsedAt: new Date() })
		.where(eq(apiTokens.id, record.id))
		.returning();

	return updated ?? null;
}
