import 'dotenv/config';

import { closeDb } from '#lib/server/db/client.js';
import { getEnv } from '#lib/server/env.js';
import { closeRedis } from '#lib/server/redis.js';
import { createWorkerServer } from './server.js';

const env = getEnv();
const server = createWorkerServer();

let shuttingDown = false;

async function shutdown(signal: string) {
	if (shuttingDown) return;
	shuttingDown = true;

	console.log(`worker shutting down (${signal})`);

	await new Promise<void>((resolve) => server.close(() => resolve()));
	await closeRedis();
	await closeDb();
}

server.on('error', (error) => {
	console.error('worker health server failed', error);
	process.exitCode = 1;
});

server.listen(env.WORKER_HEALTH_PORT, env.HOST, () => {
	console.log(`worker health listening on http://${env.HOST}:${env.WORKER_HEALTH_PORT}`);
});

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
