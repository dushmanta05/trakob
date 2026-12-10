import { expect, test } from '@playwright/test';

test('redirects an unauthenticated visitor to login', async ({ page }) => {
	await page.goto('/');

	await expect(page).toHaveURL(/\/login\?redirectTo=%2F$/);
	await expect(page.getByRole('heading', { name: 'Sign in to your job tracker.' })).toBeVisible();
});

test('keeps the health endpoint public', async ({ request }) => {
	const response = await request.get('/api/health');

	expect(response.status()).toBe(200);
	expect(await response.json()).toMatchObject({ status: 'ok' });
});
