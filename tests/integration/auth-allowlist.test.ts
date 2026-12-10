import { betterAuth } from 'better-auth';
import { describe, expect, it } from 'vitest';

import { buildAuthOptions } from '#lib/server/auth/config.js';
import { getDb } from '#lib/server/db/client.js';
import { getEnv } from '#lib/server/env.js';

const env = getEnv();
const auth = betterAuth(buildAuthOptions(env, getDb()));

const password = 'correct-horse-battery';

describe('owner allowlist', () => {
	it('rejects sign-up for a non-owner email', async () => {
		await expect(
			auth.api.signUpEmail({
				body: {
					email: 'someone@example.com',
					password,
					name: 'Someone'
				}
			})
		).rejects.toThrow(/Only the owner/);
	});

	it('allows the configured owner to sign up', async () => {
		const result = await auth.api.signUpEmail({
			body: {
				email: env.OWNER_EMAIL as string,
				password,
				name: 'Owner'
			}
		});

		expect(result.user.email).toBe(env.OWNER_EMAIL);
	});
});
