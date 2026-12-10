import { getDb } from '#lib/server/db/client.js';
import { listEmployments } from '#lib/server/db/queries/employments.js';
import { listSkills } from '#lib/server/db/queries/skills.js';
import { listWorkEntries } from '#lib/server/db/queries/work-entries.js';
import { checkHealth } from '#lib/server/health.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const db = getDb();
	const [health, skills, employments, entries] = await Promise.all([
		checkHealth(),
		listSkills(db),
		listEmployments(db),
		listWorkEntries(db)
	]);

	return {
		health,
		counts: {
			skills: skills.length,
			employments: employments.length,
			entries: entries.length,
			resumeEntries: entries.filter((entry) => entry.includeInResume).length
		}
	};
};
