import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { generateApiToken, hashApiToken } from '#lib/server/auth/tokens.js';

describe('API token helpers', () => {
	it('generates a prefixed random token and its hash', () => {
		const generated = generateApiToken();

		expect(generated.token).toMatch(/^trakob_[A-Za-z0-9_-]+$/);
		expect(generated.token.length).toBeGreaterThan(30);
		expect(generated.prefix).toBe(generated.token.slice(0, 12));
		expect(generated.hash).toBe(createHash('sha256').update(generated.token).digest('hex'));
	});

	it('hashes deterministically without storing the plaintext', () => {
		const token = 'trakob_example-token';

		expect(hashApiToken(token)).toBe(hashApiToken(token));
		expect(hashApiToken(token)).not.toContain(token);
	});

	it('generates distinct tokens', () => {
		expect(generateApiToken().token).not.toBe(generateApiToken().token);
	});
});
