import { describe, expect, it } from 'vitest';

import { checkHealth } from '#lib/server/health.js';

describe('health checks', () => {
	it('reports postgres and redis as healthy', async () => {
		const report = await checkHealth();

		expect(report.status).toBe('ok');
		expect(report.checks.database.status).toBe('ok');
		expect(report.checks.redis.status).toBe('ok');
	});
});
