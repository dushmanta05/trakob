import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import { getEnv } from '../env.js';
import * as schema from './schema.js';

export function createDatabase(url: string) {
	const client = postgres(url, {
		max: 10,
		idle_timeout: 20,
		connect_timeout: 10,
		onnotice: () => undefined
	});

	const db = drizzle(client, { schema });

	return { db, client };
}

export type Database = ReturnType<typeof createDatabase>['db'];
export type DatabaseClient = ReturnType<typeof createDatabase>['client'];

let connection: ReturnType<typeof createDatabase> | undefined;

export function getDb(): Database {
	if (!connection) {
		connection = createDatabase(getEnv().DATABASE_URL);
	}

	return connection.db;
}

export function getDbClient(): DatabaseClient {
	if (!connection) {
		connection = createDatabase(getEnv().DATABASE_URL);
	}

	return connection.client;
}

export async function closeDb(): Promise<void> {
	if (!connection) return;

	const current = connection;
	connection = undefined;
	await current.client.end({ timeout: 5 });
}
