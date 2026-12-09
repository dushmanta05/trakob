import 'dotenv/config';

import { defineConfig } from 'drizzle-kit';

export default defineConfig({
	dialect: 'postgresql',
	schema: './src/lib/server/db/schema.ts',
	out: './drizzle',
	dbCredentials: {
		url: process.env.DATABASE_URL ?? 'postgres://trakob:trakob@127.0.0.1:55432/trakob_test'
	},
	strict: true,
	verbose: true
});
