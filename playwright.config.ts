import { defineConfig, devices } from '@playwright/test';

const port = 4173;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
	testDir: './tests/e2e',
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	retries: process.env.CI ? 2 : 0,
	reporter: process.env.CI ? 'github' : 'list',
	use: {
		baseURL,
		trace: 'on-first-retry'
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] }
		}
	],
	webServer: {
		command: `pnpm dev --host 127.0.0.1 --port ${port}`,
		url: `${baseURL}/login`,
		reuseExistingServer: !process.env.CI,
		timeout: 120_000,
		env: {
			NODE_ENV: 'test',
			DATABASE_URL: 'postgres://trakob:trakob@127.0.0.1:55432/trakob_test',
			REDIS_URL: 'redis://127.0.0.1:56379',
			REDIS_PREFIX: 'trakob:e2e:',
			BETTER_AUTH_SECRET: 'test-secret-at-least-32-characters-long',
			BETTER_AUTH_URL: baseURL,
			OWNER_EMAIL: 'test@example.com',
			E2E: 'true',
			LOG_LEVEL: 'silent'
		}
	}
});
