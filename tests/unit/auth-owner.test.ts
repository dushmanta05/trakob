import { describe, expect, it } from 'vitest';

import { isOwnerEmail } from '#lib/server/auth/owner.js';

describe('isOwnerEmail', () => {
	it('accepts the configured owner email case-insensitively', () => {
		expect(isOwnerEmail('Dushmanta0511@gmail.com', 'dushmanta0511@gmail.com')).toBe(true);
		expect(isOwnerEmail('  dushmanta0511@gmail.com ', 'DUSHMANTA0511@GMAIL.COM')).toBe(true);
	});

	it('rejects any other email', () => {
		expect(isOwnerEmail('someone@example.com', 'dushmanta0511@gmail.com')).toBe(false);
	});

	it('rejects missing or empty values', () => {
		expect(isOwnerEmail(undefined, 'dushmanta0511@gmail.com')).toBe(false);
		expect(isOwnerEmail('dushmanta0511@gmail.com', undefined)).toBe(false);
		expect(isOwnerEmail('', '')).toBe(false);
	});
});
