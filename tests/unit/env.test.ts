import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { EnvValidationError, getEnv, resetEnvForTests } from '#lib/server/env.js';

const baseEnv = {
	DATABASE_URL: 'postgres://user:pass@localhost:5432/trakob',
	REDIS_URL: 'redis://localhost:6379'
};

let originalEnv: NodeJS.ProcessEnv;

beforeEach(() => {
	originalEnv = { ...process.env };
	for (const key of Object.keys(process.env)) {
		if (!(key in baseEnv) && key !== 'NODE_ENV') delete process.env[key];
	}
	Object.assign(process.env, baseEnv);
	process.env.NODE_ENV = 'test';
	resetEnvForTests();
});

afterEach(() => {
	process.env = originalEnv;
	resetEnvForTests();
});

describe('getEnv', () => {
	it('applies safe defaults', () => {
		const env = getEnv();

		expect(env.REDIS_PREFIX).toBe('trakob:');
		expect(env.APP_TIMEZONE).toBe('Asia/Kolkata');
		expect(env.EMBEDDING_DIMENSIONS).toBe(1536);
		expect(env.DAILY_SEND_CAP).toBe(10);
		expect(env.E2E).toBe(false);
	});

	it('parses boolean strings without treating "false" as truthy', () => {
		process.env.E2E = 'true';
		resetEnvForTests();
		expect(getEnv().E2E).toBe(true);

		process.env.E2E = 'false';
		resetEnvForTests();
		expect(getEnv().E2E).toBe(false);
	});

	it('rejects a missing database url', () => {
		delete process.env.DATABASE_URL;
		resetEnvForTests();

		expect(() => getEnv()).toThrow(EnvValidationError);
		expect(() => getEnv()).toThrow(/DATABASE_URL/);
	});

	it('rejects an invalid database url', () => {
		process.env.DATABASE_URL = 'not-a-url';
		resetEnvForTests();

		expect(() => getEnv()).toThrow(/DATABASE_URL/);
	});

	it('rejects an invalid timezone', () => {
		process.env.APP_TIMEZONE = 'Mars/Olympus';
		resetEnvForTests();

		expect(() => getEnv()).toThrow(/APP_TIMEZONE/);
	});

	it('does not require auth secrets during phase 0', () => {
		delete process.env.BETTER_AUTH_SECRET;
		delete process.env.BETTER_AUTH_URL;
		resetEnvForTests();

		expect(() => getEnv()).not.toThrow();
	});

	it('treats empty optional values as unset', () => {
		process.env.BETTER_AUTH_SECRET = '';
		process.env.BETTER_AUTH_URL = '';
		process.env.OWNER_EMAIL = '';
		process.env.GITHUB_CLIENT_ID = '';
		process.env.EMAIL_FROM = '';
		resetEnvForTests();

		const env = getEnv();

		expect(env.BETTER_AUTH_SECRET).toBeUndefined();
		expect(env.BETTER_AUTH_URL).toBeUndefined();
		expect(env.OWNER_EMAIL).toBeUndefined();
		expect(env.GITHUB_CLIENT_ID).toBeUndefined();
		expect(env.EMAIL_FROM).toBeUndefined();
	});
});
