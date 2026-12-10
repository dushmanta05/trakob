import { building } from '$app/env';
import type { Handle } from '@sveltejs/kit/hooks';
import { svelteKitHandler } from 'better-auth/svelte-kit';

import { getAuth } from '#lib/server/auth/index.js';
import { evaluateAuthGuard } from '#lib/server/auth/guard.js';
import { isOwnerEmail } from '#lib/server/auth/owner.js';
import { getEnv } from '#lib/server/env.js';

function isStaticPath(pathname: string): boolean {
	return (
		pathname.startsWith('/_app/') ||
		pathname === '/favicon.ico' ||
		pathname === '/favicon.svg' ||
		pathname === '/robots.txt'
	);
}

function isAuthPath(pathname: string): boolean {
	return pathname === '/api/auth' || pathname.startsWith('/api/auth/');
}

function redirectResponse(location: string): Response {
	return new Response(null, {
		status: 303,
		headers: { location }
	});
}

export const handle: Handle = async ({ event, resolve }) => {
	const pathname = event.url.pathname;

	if (isStaticPath(pathname) || pathname === '/api/health') {
		return resolve(event);
	}

	if (isAuthPath(pathname)) {
		return svelteKitHandler({ event, resolve, auth: getAuth(), building });
	}

	const auth = getAuth();
	const session = await auth.api.getSession({ headers: event.request.headers });
	const owner = session ? isOwnerEmail(session.user.email, getEnv().OWNER_EMAIL) : false;

	event.locals.user = owner && session ? session.user : null;
	event.locals.session = owner && session ? session.session : null;
	event.locals.authError = session && !owner ? 'not_owner' : null;

	const decision = evaluateAuthGuard({
		pathname,
		search: event.url.search,
		method: event.request.method,
		hasSession: Boolean(session),
		isOwner: owner
	});

	if (decision.type === 'redirect') {
		return redirectResponse(decision.location);
	}

	if (decision.type === 'unauthorized') {
		return Response.json({ error: 'unauthorized' }, { status: 401 });
	}

	if (decision.type === 'forbidden') {
		return Response.json({ error: 'forbidden' }, { status: 403 });
	}

	return svelteKitHandler({ event, resolve, auth, building });
};
