import { asc, eq } from 'drizzle-orm';

import type { SkillInput } from '../../../schemas/skills.js';
import type { Database } from '../client.js';
import { skills, type Skill } from '../schema.js';

export async function listSkills(db: Database): Promise<Skill[]> {
	return db
		.select()
		.from(skills)
		.orderBy(asc(skills.groupName), asc(skills.sortOrder), asc(skills.name));
}

export async function createSkill(db: Database, input: SkillInput): Promise<Skill> {
	const [created] = await db.insert(skills).values(input).returning();
	return created;
}

export async function updateSkill(
	db: Database,
	id: string,
	input: SkillInput
): Promise<Skill | undefined> {
	const [updated] = await db.update(skills).set(input).where(eq(skills.id, id)).returning();
	return updated;
}

export async function deleteSkill(db: Database, id: string): Promise<void> {
	await db.delete(skills).where(eq(skills.id, id));
}

export function normalizeSkillTerm(term: string): string {
	return term.trim().toLowerCase();
}

export function matchSkillsByAlias(skillList: Skill[], terms: string[]): Skill[] {
	const byTerm = new Map<string, Skill>();

	for (const skill of skillList) {
		byTerm.set(normalizeSkillTerm(skill.name), skill);
		for (const alias of skill.aliases) {
			byTerm.set(normalizeSkillTerm(alias), skill);
		}
	}

	const seen = new Set<string>();
	const matched: Skill[] = [];

	for (const term of terms) {
		const skill = byTerm.get(normalizeSkillTerm(term));
		if (!skill || seen.has(skill.id)) continue;
		seen.add(skill.id);
		matched.push(skill);
	}

	return matched;
}

export async function resolveSkillsByAlias(db: Database, terms: string[]): Promise<Skill[]> {
	return matchSkillsByAlias(await listSkills(db), terms);
}
