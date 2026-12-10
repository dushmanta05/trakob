import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import type { BetterAuthOptions } from 'better-auth';
import { APIError } from 'better-auth/api';

import type { Database } from '../db/client.js';
import * as schema from '../db/schema.js';
import type { Env } from '../env.js';
import { isOwnerEmail } from './owner.js';
import { shouldEnableTestAuth } from './test-auth.js';

export class AuthConfigError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'AuthConfigError';
	}
}

export function missingAuthConfig(env: Env): string[] {
	const testAuth = shouldEnableTestAuth(env);
	const missing: string[] = [];

	if (!env.BETTER_AUTH_SECRET) missing.push('BETTER_AUTH_SECRET');
	if (!env.OWNER_EMAIL) missing.push('OWNER_EMAIL');
	if (env.NODE_ENV === 'production' && !env.BETTER_AUTH_URL) missing.push('BETTER_AUTH_URL');

	if (env.NODE_ENV === 'production' && !testAuth) {
		if (!env.GITHUB_CLIENT_ID) missing.push('GITHUB_CLIENT_ID');
		if (!env.GITHUB_CLIENT_SECRET) missing.push('GITHUB_CLIENT_SECRET');
	}

	return missing;
}

export function assertOwnerCanCreateUser(
	email: string | null | undefined,
	ownerEmail: string | null | undefined
): void {
	if (!isOwnerEmail(email, ownerEmail)) {
		throw new APIError('FORBIDDEN', { message: 'Only the owner can sign in.' });
	}
}

export function buildAuthOptions(env: Env, db: Database): BetterAuthOptions {
	const missing = missingAuthConfig(env);
	if (missing.length > 0) {
		throw new AuthConfigError(`Missing auth configuration: ${missing.join(', ')}`);
	}

	const testAuth = shouldEnableTestAuth(env);
	const trustedOrigins = [
		env.BETTER_AUTH_URL,
		...(env.NODE_ENV === 'production'
			? []
			: [
					'http://localhost:3000',
					'http://localhost:4173',
					'http://localhost:4183',
					'http://127.0.0.1:3000',
					'http://127.0.0.1:4173',
					'http://127.0.0.1:4183'
				])
	].filter((value): value is string => Boolean(value));

	return {
		database: drizzleAdapter(db, { provider: 'pg', schema }),
		secret: env.BETTER_AUTH_SECRET,
		baseURL: env.BETTER_AUTH_URL,
		trustedOrigins,
		socialProviders:
			env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
				? {
						github: {
							clientId: env.GITHUB_CLIENT_ID,
							clientSecret: env.GITHUB_CLIENT_SECRET
						}
					}
				: undefined,
		emailAndPassword: {
			enabled: testAuth
		},
		databaseHooks: {
			user: {
				create: {
					before: (user) => {
						assertOwnerCanCreateUser(user.email, env.OWNER_EMAIL);
						return Promise.resolve({ data: user });
					}
				}
			}
		}
	};
}
