import 'dotenv/config';

import { migrate } from 'drizzle-orm/postgres-js/migrator';

import { closeDb, getDb } from '#lib/server/db/client.js';

try {
	await migrate(getDb(), { migrationsFolder: './drizzle' });
	console.log('migrations applied');
} finally {
	await closeDb();
}
