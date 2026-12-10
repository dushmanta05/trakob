import type { AddressInfo } from 'node:net';

import { afterEach, describe, expect, it } from 'vitest';

import { createLatexServer } from '../../services/latex/src/server.js';

const servers: ReturnType<typeof createLatexServer>[] = [];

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

async function listen(server: ReturnType<typeof createLatexServer>) {
	servers.push(server);
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	return (server.address() as AddressInfo).port;
}

describe('latex service', () => {
	it('reports health', async () => {
		const server = createLatexServer();
		const port = await listen(server);

		const response = await fetch(`http://127.0.0.1:${port}/health`);

		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({ status: 'ok', service: 'latex' });
	});

	it('rejects a compile request without a source', async () => {
		const server = createLatexServer();
		const port = await listen(server);

		const response = await fetch(`http://127.0.0.1:${port}/compile`, { method: 'POST' });

		expect(response.status).toBe(400);
		expect(await response.json()).toMatchObject({ error: 'invalid_request' });
	});

	it('returns 404 for unknown routes', async () => {
		const server = createLatexServer();
		const port = await listen(server);

		const response = await fetch(`http://127.0.0.1:${port}/nope`);

		expect(response.status).toBe(404);
	});
});
