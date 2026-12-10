import { describe, expect, it } from 'vitest';

import { shouldEnableTestAuth } from '#lib/server/auth/test-auth.js';

describe('shouldEnableTestAuth', () => {
	it('enables email/password only in test mode with E2E enabled', () => {
		expect(shouldEnableTestAuth({ NODE_ENV: 'test', E2E: true })).toBe(true);
	});

	it('never enables test auth in production', () => {
		expect(shouldEnableTestAuth({ NODE_ENV: 'production', E2E: true })).toBe(false);
	});

	it('stays disabled when E2E is off or the environment is not test', () => {
		expect(shouldEnableTestAuth({ NODE_ENV: 'test', E2E: false })).toBe(false);
		expect(shouldEnableTestAuth({ NODE_ENV: 'development', E2E: true })).toBe(false);
	});
});
