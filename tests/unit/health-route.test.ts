import { beforeEach, describe, expect, it, vi } from 'vitest';

const checkHealth = vi.fn();

vi.mock('#lib/server/health.js', () => ({ checkHealth }));

const { GET } = await import('../../src/routes/api/health/+server.js');

function report(status: 'ok' | 'degraded') {
	return {
		status,
		timestamp: '2026-12-09T12:00:00.000Z',
		checks: {
			database: { status: 'ok' as const, latencyMs: 1 },
			redis: { status: 'ok' as const, latencyMs: 1 }
		}
	};
}

beforeEach(() => {
	checkHealth.mockReset();
});

describe('GET /api/health', () => {
	it('returns 200 for a healthy system', async () => {
		checkHealth.mockResolvedValue(report('ok'));

		const response = await GET();

		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({ status: 'ok' });
	});

	it('returns 503 for a degraded system', async () => {
		checkHealth.mockResolvedValue(report('degraded'));

		const response = await GET();

		expect(response.status).toBe(503);
	});
});
