import { describe, expect, it } from 'vitest';

import { evaluateAuthGuard } from '#lib/server/auth/guard.js';

function input(overrides: Partial<Parameters<typeof evaluateAuthGuard>[0]> = {}) {
	return {
		pathname: '/',
		search: '',
		method: 'GET',
		hasSession: false,
		isOwner: false,
		...overrides
	};
}

describe('evaluateAuthGuard', () => {
	it('redirects unauthenticated page requests to login', () => {
		const decision = evaluateAuthGuard(input({ pathname: '/jobs/42', search: '?tab=notes' }));

		expect(decision).toEqual({
			type: 'redirect',
			location: '/login?redirectTo=%2Fjobs%2F42%3Ftab%3Dnotes'
		});
	});

	it('returns 401 for unauthenticated API requests', () => {
		expect(evaluateAuthGuard(input({ pathname: '/api/jobs', method: 'POST' }))).toEqual({
			type: 'unauthorized'
		});
	});

	it('allows public paths without a session', () => {
		for (const pathname of [
			'/login',
			'/api/auth/callback/github',
			'/api/health',
			'/api/extension/jobs',
			'/robots.txt',
			'/_app/immutable/entry/start.js'
		]) {
			expect(evaluateAuthGuard(input({ pathname }))).toEqual({ type: 'allow' });
		}
	});

	it('allows the owner through', () => {
		expect(
			evaluateAuthGuard(input({ pathname: '/jobs', hasSession: true, isOwner: true }))
		).toEqual({ type: 'allow' });
	});

	it('redirects a non-owner page request', () => {
		expect(evaluateAuthGuard(input({ pathname: '/', hasSession: true, isOwner: false }))).toEqual({
			type: 'redirect',
			location: '/login?error=not_owner'
		});
	});

	it('returns 403 for a non-owner API request', () => {
		expect(
			evaluateAuthGuard(input({ pathname: '/api/jobs', hasSession: true, isOwner: false }))
		).toEqual({ type: 'forbidden' });
	});

	it('protects form actions on page routes', () => {
		expect(evaluateAuthGuard(input({ pathname: '/work-log', method: 'POST' }))).toEqual({
			type: 'redirect',
			location: '/login?redirectTo=%2Fwork-log'
		});
	});
});
