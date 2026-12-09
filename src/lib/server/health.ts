import { sql } from 'drizzle-orm';

import { getDb } from './db/client.js';
import { pingRedis } from './redis.js';

const HEALTH_TIMEOUT_MS = 3000;

export type HealthCheck = {
	status: 'ok' | 'error';
	latencyMs: number;
	error?: string;
};

export type HealthReport = {
	status: 'ok' | 'degraded';
	timestamp: string;
	checks: {
		database: HealthCheck;
		redis: HealthCheck;
	};
};

export type HealthDeps = {
	checkDatabase: () => Promise<void>;
	checkRedis: () => Promise<void>;
	now: () => Date;
};

const defaultDeps: HealthDeps = {
	checkDatabase: async () => {
		await getDb().execute(sql`select 1`);
	},
	checkRedis: pingRedis,
	now: () => new Date()
};

async function withTimeout(check: () => Promise<void>): Promise<void> {
	let timer: ReturnType<typeof setTimeout> | undefined;

	try {
		await Promise.race([
			check(),
			new Promise<never>((_, reject) => {
				timer = setTimeout(() => reject(new Error('Health check timed out')), HEALTH_TIMEOUT_MS);
			})
		]);
	} finally {
		if (timer) clearTimeout(timer);
	}
}

async function runCheck(check: () => Promise<void>): Promise<HealthCheck> {
	const startedAt = performance.now();

	try {
		await withTimeout(check);
		return { status: 'ok', latencyMs: Math.round(performance.now() - startedAt) };
	} catch (error) {
		return {
			status: 'error',
			latencyMs: Math.round(performance.now() - startedAt),
			error: error instanceof Error ? error.message : 'Unknown health check error'
		};
	}
}

export async function checkHealth(deps: Partial<HealthDeps> = {}): Promise<HealthReport> {
	const resolved = { ...defaultDeps, ...deps };
	const [database, redis] = await Promise.all([
		runCheck(resolved.checkDatabase),
		runCheck(resolved.checkRedis)
	]);

	return {
		status: database.status === 'ok' && redis.status === 'ok' ? 'ok' : 'degraded',
		timestamp: resolved.now().toISOString(),
		checks: { database, redis }
	};
}
