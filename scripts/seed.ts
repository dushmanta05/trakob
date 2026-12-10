import 'dotenv/config';

import { closeDb, getDb } from '#lib/server/db/client.js';
import { seedDatabase } from '#lib/server/db/seed.js';

try {
	const result = await seedDatabase(getDb());
	console.log(JSON.stringify(result));
} finally {
	await closeDb();
}
