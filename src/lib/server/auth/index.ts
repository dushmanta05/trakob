import { betterAuth } from 'better-auth';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { getRequestEvent } from '$app/server';

import { getDb } from '../db/client.js';
import { getEnv } from '../env.js';
import { buildAuthOptions } from './config.js';

function createAuth() {
	return betterAuth({
		...buildAuthOptions(getEnv(), getDb()),
		plugins: [sveltekitCookies(getRequestEvent)]
	});
}

let instance: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
	if (!instance) {
		instance = createAuth();
	}

	return instance;
}

export function resetAuthForTests(): void {
	instance = undefined;
}
