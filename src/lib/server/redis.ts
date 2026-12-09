import Redis, { type RedisOptions } from 'ioredis';

import { getEnv } from './env.js';

let client: Redis | undefined;

export function createRedisConnection(options: RedisOptions = {}): Redis {
	const env = getEnv();

	return new Redis(env.REDIS_URL, {
		keyPrefix: env.REDIS_PREFIX,
		maxRetriesPerRequest: null,
		...options
	});
}

export function getRedis(): Redis {
	if (!client) client = createRedisConnection();

	return client;
}

export async function pingRedis(): Promise<void> {
	const env = getEnv();
	const probe = new Redis(env.REDIS_URL, {
		keyPrefix: env.REDIS_PREFIX,
		lazyConnect: true,
		connectTimeout: 2000,
		maxRetriesPerRequest: 1,
		enableOfflineQueue: false,
		retryStrategy: () => null
	});

	try {
		await probe.connect();
		await probe.ping();
	} finally {
		probe.disconnect();
	}
}

export async function closeRedis(): Promise<void> {
	if (!client) return;

	const current = client;
	client = undefined;
	await current.quit();
}
