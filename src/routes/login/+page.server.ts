import { redirect } from '@sveltejs/kit';

import { safeRedirectTo } from '#lib/server/auth/guard.js';
import { getEnv } from '#lib/server/env.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user) redirect(303, '/');

	const env = getEnv();

	return {
		redirectTo: safeRedirectTo(url.searchParams.get('redirectTo')),
		error: url.searchParams.get('error'),
		authConfigured: Boolean(
			env.BETTER_AUTH_SECRET && env.OWNER_EMAIL && env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET
		)
	};
};
