import { describe, expect, it } from 'vitest';

import { getDb } from '#lib/server/db/client.js';
import { getProfile, saveProfile } from '#lib/server/db/queries/profile.js';
import { profile } from '#lib/server/db/schema.js';

const input = {
	fullName: 'Dushmanta Behera',
	phone: '(+91) 9556515251',
	email: 'dushmanta0511@gmail.com',
	githubUrl: 'https://github.com/dushmanta05',
	linkedinUrl: 'https://www.linkedin.com/in/dushmanta-behera',
	portfolioUrl: 'https://dushmanta.dev',
	location: 'India',
	education: [
		{
			institution: 'VSSUT, Burla',
			location: 'Burla, Odisha',
			degree: 'B.Tech Electrical Engineering',
			startYear: 2015,
			endYear: 2019
		}
	],
	otherActivities: [
		{
			label: 'Open Source',
			description: 'Contributed to Brave and LangChain',
			url: 'https://dushmanta.dev/oss-contributions'
		}
	]
};

describe('profile queries', () => {
	it('returns null before a profile exists', async () => {
		expect(await getProfile(getDb())).toBeNull();
	});

	it('creates and updates the single profile row', async () => {
		const db = getDb();
		const created = await saveProfile(db, input);

		expect(created.fullName).toBe(input.fullName);
		expect(created.education).toEqual(input.education);

		const updated = await saveProfile(db, { ...input, fullName: 'Dushmanta B.' });
		expect(updated.id).toBe(created.id);
		expect(updated.fullName).toBe('Dushmanta B.');

		const rows = await db.select().from(profile);
		expect(rows).toHaveLength(1);
	});
});
