import { describe, expect, it } from 'vitest';

import { employmentInputSchema } from '#lib/schemas/employments.js';
import { profileInputSchema } from '#lib/schemas/profile.js';
import { skillInputSchema } from '#lib/schemas/skills.js';
import { workEntryInputSchema } from '#lib/schemas/work-entries.js';
import { formBoolean, formCsv, formIds } from '#lib/server/form-data.js';
import { formatZodErrors } from '#lib/server/validation.js';

describe('profileInputSchema', () => {
	const valid = {
		fullName: 'Dushmanta Behera',
		email: 'dushmanta0511@gmail.com',
		githubUrl: 'https://github.com/dushmanta05',
		education: [
			{
				institution: 'VSSUT, Burla',
				degree: 'B.Tech Electrical Engineering',
				startYear: 2015,
				endYear: 2019
			}
		],
		otherActivities: [
			{
				label: 'Open source',
				description: 'Contributed to Brave and LangChain',
				url: 'https://dushmanta.dev/oss-contributions'
			}
		]
	};

	it('accepts a valid profile', () => {
		expect(profileInputSchema.parse(valid).fullName).toBe('Dushmanta Behera');
	});

	it('rejects invalid email and url values', () => {
		const result = profileInputSchema.safeParse({
			...valid,
			email: 'not-an-email',
			githubUrl: 'not-a-url'
		});

		expect(result.success).toBe(false);
	});

	it('rejects an invalid education year', () => {
		const result = profileInputSchema.safeParse({
			...valid,
			education: [{ ...valid.education[0], startYear: 1800 }]
		});

		expect(result.success).toBe(false);
	});
});

describe('skillInputSchema', () => {
	it('trims values and defaults flags', () => {
		const skill = skillInputSchema.parse({
			name: '  Python  ',
			groupName: ' Languages ',
			aliases: ['py']
		});

		expect(skill.name).toBe('Python');
		expect(skill.groupName).toBe('Languages');
		expect(skill.isPrimary).toBe(false);
		expect(skill.includeInResume).toBe(true);
	});

	it('rejects an empty name', () => {
		expect(skillInputSchema.safeParse({ name: ' ', groupName: 'Languages' }).success).toBe(false);
	});
});

describe('employmentInputSchema', () => {
	it('accepts a role with no end date', () => {
		const parsed = employmentInputSchema.parse({
			company: 'HyScaler',
			title: 'SDE-1',
			startDate: '2025-08-01',
			endDate: ''
		});

		expect(parsed.endDate).toBeUndefined();
	});

	it('rejects an end date before the start date', () => {
		const result = employmentInputSchema.safeParse({
			company: 'HyScaler',
			title: 'SDE-1',
			startDate: '2025-08-01',
			endDate: '2024-01-01'
		});

		expect(result.success).toBe(false);
	});
});

describe('workEntryInputSchema', () => {
	it('accepts a valid entry', () => {
		const parsed = workEntryInputSchema.parse({
			employmentId: '0192b4c0-0000-7000-8000-000000000000',
			title: 'Cache layer',
			description: 'Used Redis HSET/ZSET',
			categories: ['backend'],
			skillIds: ['0192b4c0-0000-7000-8000-000000000001']
		});

		expect(parsed.includeInResume).toBe(true);
		expect(parsed.pinned).toBe(false);
	});

	it('rejects a bad employment id', () => {
		const result = workEntryInputSchema.safeParse({
			employmentId: 'not-a-uuid',
			title: 'Cache layer',
			description: 'Used Redis'
		});

		expect(result.success).toBe(false);
	});
});

describe('form helpers and zod errors', () => {
	it('parses checkboxes, csv, and repeated ids', () => {
		const data = new FormData();
		data.set('include', 'on');
		data.set('categories', 'backend, performance, caching');
		data.append('skillIds', 'a');
		data.append('skillIds', 'b');
		data.append('skillIds', '');

		expect(formBoolean(data, 'include')).toBe(true);
		expect(formBoolean(data, 'missing')).toBe(false);
		expect(formCsv(data, 'categories')).toEqual(['backend', 'performance', 'caching']);
		expect(formIds(data, 'skillIds')).toEqual(['a', 'b']);
	});

	it('flattens zod issues to the first message per field', () => {
		const result = skillInputSchema.safeParse({ name: '', groupName: '' });

		expect(result.success).toBe(false);
		if (result.success) return;

		const errors = formatZodErrors(result.error);
		expect(errors.name).toBeTypeOf('string');
		expect(errors.groupName).toBeTypeOf('string');
	});
});
