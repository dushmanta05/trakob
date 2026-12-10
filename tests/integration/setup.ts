import { config } from 'dotenv';
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { afterAll, beforeAll, beforeEach } from 'vitest';

config({ path: '.env.test', quiet: true });
process.env.NODE_ENV = 'test';

const { getDb, closeDb } = await import('#lib/server/db/client.js');
const { closeRedis } = await import('#lib/server/redis.js');

beforeAll(async () => {
	await migrate(getDb(), { migrationsFolder: './drizzle' });
});

beforeEach(async () => {
	await getDb().execute(
		sql`truncate table "user", session, account, verification, api_tokens, app_settings, bullet_variants, work_entry_skills, work_entries, employments, skills, profile, resume_versions, resume_templates restart identity cascade`
	);
});

afterAll(async () => {
	await closeRedis();
	await closeDb();
});
