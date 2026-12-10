import { checkHealth } from '#lib/server/health.js';

export async function load() {
	return {
		health: await checkHealth()
	};
}
