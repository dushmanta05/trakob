import { describe, expect, it } from 'vitest';

import { getDb } from '#lib/server/db/client.js';
import {
	createEmployment,
	deleteEmployment,
	listEmployments,
	updateEmployment
} from '#lib/server/db/queries/employments.js';

const input = {
	company: 'HyScaler',
	title: 'SDE-1',
	startDate: '2025-08-01',
	endDate: undefined,
	location: 'Remote',
	sortOrder: 0
};

describe('employment queries', () => {
	it('creates, lists, updates, and deletes roles', async () => {
		const db = getDb();
		const created = await createEmployment(db, input);
		expect(created.company).toBe('HyScaler');

		const listed = await listEmployments(db);
		expect(listed).toHaveLength(1);

		const updated = await updateEmployment(db, created.id, {
			...input,
			title: 'Software Engineer',
			endDate: '2026-01-01'
		});
		expect(updated?.title).toBe('Software Engineer');

		await deleteEmployment(db, created.id);
		expect(await listEmployments(db)).toHaveLength(0);
	});

	it('lists roles by sort order and dates', async () => {
		const db = getDb();
		await createEmployment(db, {
			...input,
			company: 'Older',
			startDate: '2023-01-01',
			sortOrder: 2
		});
		await createEmployment(db, {
			...input,
			company: 'Newer',
			startDate: '2025-01-01',
			sortOrder: 1
		});

		expect((await listEmployments(db)).map((role) => role.company)).toEqual(['Newer', 'Older']);
	});
});
