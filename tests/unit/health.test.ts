import { describe, expect, it, vi } from 'vitest';

import { checkHealth } from '#lib/server/health.js';

describe('checkHealth', () => {
	it('reports ok when every dependency responds', async () => {
		const report = await checkHealth({
			checkDatabase: vi.fn().mockResolvedValue(undefined),
			checkRedis: vi.fn().mockResolvedValue(undefined),
			now: () => new Date('2026-12-09T12:00:00.000Z')
		});

		expect(report.status).toBe('ok');
		expect(report.timestamp).toBe('2026-12-09T12:00:00.000Z');
		expect(report.checks.database.status).toBe('ok');
		expect(report.checks.database.latencyMs).toBeGreaterThanOrEqual(0);
		expect(report.checks.redis.status).toBe('ok');
		expect(report.checks.redis.latencyMs).toBeGreaterThanOrEqual(0);
	});

	it('reports degraded and keeps the failing dependency error', async () => {
		const report = await checkHealth({
			checkDatabase: vi.fn().mockRejectedValue(new Error('db down')),
			checkRedis: vi.fn().mockResolvedValue(undefined),
			now: () => new Date('2026-12-09T12:00:00.000Z')
		});

		expect(report.status).toBe('degraded');
		expect(report.checks.database).toMatchObject({
			status: 'error',
			error: 'db down'
		});
		expect(report.checks.redis).toMatchObject({ status: 'ok' });
	});

	it('does not leak stacks or non-error values', async () => {
		const report = await checkHealth({
			checkDatabase: vi.fn().mockRejectedValue('nope'),
			checkRedis: vi.fn().mockResolvedValue(undefined),
			now: () => new Date('2026-12-09T12:00:00.000Z')
		});

		expect(report.checks.database.error).toBe('Unknown health check error');
	});
});
