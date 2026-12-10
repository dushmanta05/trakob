import type { Env } from '../env.js';

export function shouldEnableTestAuth(env: Pick<Env, 'NODE_ENV' | 'E2E'>): boolean {
	return env.NODE_ENV === 'test' && env.E2E;
}
