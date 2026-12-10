import { describe, expect, it } from 'vitest';

import { getDb } from '#lib/server/db/client.js';
import {
	createSkill,
	deleteSkill,
	listSkills,
	resolveSkillsByAlias,
	updateSkill
} from '#lib/server/db/queries/skills.js';

describe('skill queries', () => {
	it('creates and lists skills by group and order', async () => {
		const db = getDb();
		await createSkill(db, {
			name: 'Python',
			groupName: 'Languages',
			aliases: ['py'],
			isPrimary: true,
			includeInResume: true,
			sortOrder: 2
		});
		await createSkill(db, {
			name: 'PostgreSQL',
			groupName: 'Databases',
			aliases: ['postgres', 'pg'],
			isPrimary: true,
			includeInResume: true,
			sortOrder: 1
		});

		const items = await listSkills(db);

		expect(items.map((skill) => skill.name)).toEqual(['PostgreSQL', 'Python']);
	});

	it('enforces case-insensitive unique names', async () => {
		const db = getDb();
		await createSkill(db, {
			name: 'Python',
			groupName: 'Languages',
			aliases: [],
			isPrimary: true,
			includeInResume: true,
			sortOrder: 0
		});

		await expect(
			createSkill(db, {
				name: 'python',
				groupName: 'Languages',
				aliases: [],
				isPrimary: true,
				includeInResume: true,
				sortOrder: 0
			})
		).rejects.toThrow();
	});

	it('updates and deletes a skill', async () => {
		const db = getDb();
		const created = await createSkill(db, {
			name: 'Node.js',
			groupName: 'Frameworks & Libraries',
			aliases: ['node'],
			isPrimary: true,
			includeInResume: true,
			sortOrder: 0
		});

		const updated = await updateSkill(db, created.id, {
			name: 'Node.js',
			groupName: 'Frameworks & Libraries',
			aliases: ['node', 'nodejs'],
			isPrimary: true,
			includeInResume: false,
			sortOrder: 1
		});

		expect(updated?.includeInResume).toBe(false);
		expect(updated?.aliases).toContain('nodejs');

		await deleteSkill(db, created.id);
		expect(await listSkills(db)).toHaveLength(0);
	});

	it('resolves skills by canonical name or alias', async () => {
		const db = getDb();
		await createSkill(db, {
			name: 'PostgreSQL',
			groupName: 'Databases',
			aliases: ['postgres', 'pg'],
			isPrimary: true,
			includeInResume: true,
			sortOrder: 0
		});
		await createSkill(db, {
			name: 'Redis',
			groupName: 'Tools & Platforms',
			aliases: [],
			isPrimary: false,
			includeInResume: false,
			sortOrder: 1
		});

		const resolved = await resolveSkillsByAlias(db, ['PG', 'redis', 'unknown']);

		expect(resolved.map((skill) => skill.name)).toEqual(['PostgreSQL', 'Redis']);
	});
});
