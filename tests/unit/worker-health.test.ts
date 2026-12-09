import type { AddressInfo } from 'node:net';

import { afterEach, describe, expect, it } from 'vitest';

import { createWorkerServer } from '../../worker/server.js';

const servers: ReturnType<typeof createWorkerServer>[] = [];

afterEach(async () => {
	await Promise.all(
		servers.splice(0).map(
			(server) =>
				new Promise<void>((resolve, reject) => {
					server.close((error) => (error ? reject(error) : resolve()));
				})
		)
	);
});

async function listen(server: ReturnType<typeof createWorkerServer>) {
	servers.push(server);
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	return (server.address() as AddressInfo).port;
}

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

describe('worker health server', () => {
	it('returns 200 for a healthy worker', async () => {
		const server = createWorkerServer(() => Promise.resolve(report('ok')));
		const port = await listen(server);

		const response = await fetch(`http://127.0.0.1:${port}/health`);

		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({ status: 'ok' });
	});

	it('returns 503 when a dependency is degraded', async () => {
		const server = createWorkerServer(() => Promise.resolve(report('degraded')));
		const port = await listen(server);

		const response = await fetch(`http://127.0.0.1:${port}/health`);

		expect(response.status).toBe(503);
	});

	it('returns 404 for unknown routes', async () => {
		const server = createWorkerServer(() => Promise.resolve(report('ok')));
		const port = await listen(server);

		const response = await fetch(`http://127.0.0.1:${port}/nope`);

		expect(response.status).toBe(404);
	});
});
