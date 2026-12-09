import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

import { checkHealth, type HealthReport } from '#lib/server/health.js';

export type HealthCheck = () => Promise<HealthReport>;

async function handleRequest(
	check: HealthCheck,
	request: IncomingMessage,
	response: ServerResponse
) {
	if (request.method === 'GET' && request.url === '/health') {
		const report = await check();
		response.writeHead(report.status === 'ok' ? 200 : 503, {
			'content-type': 'application/json'
		});
		response.end(JSON.stringify(report));
		return;
	}

	response.writeHead(404, { 'content-type': 'application/json' });
	response.end(JSON.stringify({ error: 'not_found' }));
}

export function createWorkerServer(check: HealthCheck = checkHealth): Server {
	return createServer((request, response) => {
		void handleRequest(check, request, response);
	});
}
