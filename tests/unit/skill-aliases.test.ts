import { describe, expect, it } from 'vitest';

import { matchSkillsByAlias, normalizeSkillTerm } from '#lib/server/db/queries/skills.js';

const skills = [
	{
		id: '1',
		name: 'PostgreSQL',
		groupName: 'Databases',
		aliases: ['postgres', 'pg'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 1,
		createdAt: new Date(),
		updatedAt: new Date()
	},
	{
		id: '2',
		name: 'JavaScript',
		groupName: 'Languages',
		aliases: ['js'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 2,
		createdAt: new Date(),
		updatedAt: new Date()
	}
];

describe('skill alias matching', () => {
	it('normalizes whitespace and case', () => {
		expect(normalizeSkillTerm('  Postgres  ')).toBe('postgres');
	});

	it('matches canonical names and aliases', () => {
		expect(matchSkillsByAlias(skills, ['PG', 'javascript']).map((skill) => skill.name)).toEqual([
			'PostgreSQL',
			'JavaScript'
		]);
	});

	it('ignores unknown terms and duplicates', () => {
		expect(matchSkillsByAlias(skills, ['pg', 'pg', 'unknown']).map((skill) => skill.name)).toEqual([
			'PostgreSQL'
		]);
	});
});
