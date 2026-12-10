import { resumeDataSchema, type ResumeData } from '../../schemas/resume.js';
import type { Database } from '../db/client.js';
import { listEmployments } from '../db/queries/employments.js';
import { getProfile } from '../db/queries/profile.js';
import { listSkills } from '../db/queries/skills.js';
import { listWorkEntries } from '../db/queries/work-entries.js';

const SKILL_GROUP_ORDER = ['Languages', 'Frameworks & Libraries', 'Databases', 'Tools & Platforms'];

export class ResumeBuildError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'ResumeBuildError';
	}
}

export async function buildResumeData(db: Database): Promise<ResumeData> {
	const [profile, skills, employments, entries] = await Promise.all([
		getProfile(db),
		listSkills(db),
		listEmployments(db),
		listWorkEntries(db)
	]);

	if (!profile) {
		throw new ResumeBuildError('Profile is required before a resume can be rendered.');
	}

	const skillsByGroup = new Map<string, string[]>();
	for (const skill of skills) {
		if (!skill.includeInResume) continue;
		const group = skillsByGroup.get(skill.groupName) ?? [];
		group.push(skill.name);
		skillsByGroup.set(skill.groupName, group);
	}

	const groupRank = new Map(SKILL_GROUP_ORDER.map((group, index) => [group, index]));
	const skillGroups = [...skillsByGroup.entries()]
		.map(([group, names]) => ({ group, skills: names }))
		.sort((a, b) => {
			const rankA = groupRank.get(a.group) ?? SKILL_GROUP_ORDER.length;
			const rankB = groupRank.get(b.group) ?? SKILL_GROUP_ORDER.length;
			return rankA - rankB || a.group.localeCompare(b.group);
		});

	const entriesByEmployment = new Map<string, typeof entries>();
	for (const entry of entries) {
		const list = entriesByEmployment.get(entry.employmentId) ?? [];
		list.push(entry);
		entriesByEmployment.set(entry.employmentId, list);
	}

	const resumeEmployments = employments.map((employment) => ({
		employmentId: employment.id,
		company: employment.company,
		title: employment.title,
		startDate: employment.startDate,
		endDate: employment.endDate,
		bullets: (entriesByEmployment.get(employment.id) ?? [])
			.filter((entry) => entry.includeInResume)
			.map((entry) => ({
				entryId: entry.id,
				text: entry.originalBullet?.trim() || entry.description,
				techUsed: entry.skills.map((skill) => skill.name)
			}))
	}));

	return resumeDataSchema.parse({
		profile: {
			fullName: profile.fullName,
			phone: profile.phone ?? undefined,
			email: profile.email ?? undefined,
			githubUrl: profile.githubUrl ?? undefined,
			linkedinUrl: profile.linkedinUrl ?? undefined,
			portfolioUrl: profile.portfolioUrl ?? undefined,
			location: profile.location ?? undefined
		},
		employments: resumeEmployments,
		skills: skillGroups,
		activities: profile.otherActivities.map((activity) => ({
			label: activity.label,
			description: activity.description,
			url: activity.url
		})),
		education: profile.education.map((item) => ({
			institution: item.institution,
			location: item.location,
			degree: item.degree,
			startYear: item.startYear,
			endYear: item.endYear
		})),
		validation: { ok: true, issues: [] }
	});
}
