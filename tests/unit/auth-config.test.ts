import { describe, expect, it } from 'vitest';

import { safeRedirectTo } from '#lib/server/auth/guard.js';
import { assertOwnerCanCreateUser, missingAuthConfig } from '#lib/server/auth/config.js';
import type { Env } from '#lib/server/env.js';

const baseEnv = {
	NODE_ENV: 'test',
	E2E: false,
	BETTER_AUTH_SECRET: 'a'.repeat(32),
	BETTER_AUTH_URL: 'http://localhost:3000',
	GITHUB_CLIENT_ID: 'client-id',
	GITHUB_CLIENT_SECRET: 'client-secret',
	OWNER_EMAIL: 'owner@example.com'
} as Env;

describe('auth configuration', () => {
	it('reports missing production GitHub credentials', () => {
		const env = {
			...baseEnv,
			NODE_ENV: 'production',
			GITHUB_CLIENT_ID: undefined,
			GITHUB_CLIENT_SECRET: undefined
		} as Env;

		expect(missingAuthConfig(env)).toEqual(['GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET']);
	});

	it('still requires GitHub credentials in production when E2E is set', () => {
		const env = {
			...baseEnv,
			NODE_ENV: 'production',
			E2E: true,
			GITHUB_CLIENT_ID: undefined,
			GITHUB_CLIENT_SECRET: undefined
		} as Env;

		expect(missingAuthConfig(env)).toEqual(['GITHUB_CLIENT_ID', 'GITHUB_CLIENT_SECRET']);
	});

	it('does not require GitHub credentials for test-only auth', () => {
		const env = {
			...baseEnv,
			NODE_ENV: 'test',
			E2E: true,
			GITHUB_CLIENT_ID: undefined,
			GITHUB_CLIENT_SECRET: undefined
		} as Env;

		expect(missingAuthConfig(env)).toEqual([]);
	});

	it('rejects non-owner user creation', () => {
		expect(() => assertOwnerCanCreateUser('other@example.com', 'owner@example.com')).toThrow(
			/Only the owner/
		);
		expect(() => assertOwnerCanCreateUser('owner@example.com', 'owner@example.com')).not.toThrow();
	});

	it('only accepts local redirect targets', () => {
		expect(safeRedirectTo('/jobs/1?tab=notes')).toBe('/jobs/1?tab=notes');
		expect(safeRedirectTo('https://evil.example')).toBe('/');
		expect(safeRedirectTo('//evil.example')).toBe('/');
		expect(safeRedirectTo(null)).toBe('/');
	});
});
