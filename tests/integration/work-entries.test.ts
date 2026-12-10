import { describe, expect, it } from 'vitest';

import { getDb } from '#lib/server/db/client.js';
import { createEmployment, deleteEmployment } from '#lib/server/db/queries/employments.js';
import {
	addBulletVariant,
	createWorkEntry,
	deleteBulletVariant,
	deleteWorkEntry,
	getWorkEntry,
	listWorkEntries,
	updateBulletVariant,
	updateWorkEntry
} from '#lib/server/db/queries/work-entries.js';
import { createSkill } from '#lib/server/db/queries/skills.js';

async function setup() {
	const db = getDb();
	const employment = await createEmployment(db, {
		company: 'HyScaler',
		title: 'SDE-1',
		startDate: '2025-08-01',
		endDate: undefined,
		location: undefined,
		sortOrder: 0
	});
	const redis = await createSkill(db, {
		name: 'Redis',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 0
	});
	return { db, employment, redis };
}

describe('work entry queries', () => {
	it('creates an entry with skills and variants', async () => {
		const { db, employment, redis } = await setup();

		const created = await createWorkEntry(db, {
			employmentId: employment.id,
			title: 'Redis cache layer',
			description: 'Used Redis HSET/ZSET structures',
			impact: 'Cache lookup time down 40%',
			originalBullet: 'Designed an aggregated cache layer',
			categories: ['backend', 'caching'],
			includeInResume: true,
			pinned: true,
			sortOrder: 1,
			skillIds: [redis.id],
			variants: [{ label: 'short', text: 'Cut cache lookup by 40%.', approved: true, sortOrder: 0 }]
		});

		expect(created.skills.map((skill) => skill.name)).toEqual(['Redis']);
		expect(created.variants).toHaveLength(1);

		const loaded = await getWorkEntry(db, created.id);
		expect(loaded?.pinned).toBe(true);
	});

	it('filters by include, pinned, and employment', async () => {
		const { db, employment, redis } = await setup();
		await createWorkEntry(db, {
			employmentId: employment.id,
			title: 'Included',
			description: 'Included work',
			categories: [],
			includeInResume: true,
			pinned: false,
			sortOrder: 0,
			skillIds: [redis.id],
			variants: []
		});
		await createWorkEntry(db, {
			employmentId: employment.id,
			title: 'Hidden',
			description: 'Hidden work',
			categories: [],
			includeInResume: false,
			pinned: true,
			sortOrder: 1,
			skillIds: [],
			variants: []
		});

		expect(
			(await listWorkEntries(db, { includeInResume: true })).map((entry) => entry.title)
		).toEqual(['Included']);
		expect((await listWorkEntries(db, { pinned: true })).map((entry) => entry.title)).toEqual([
			'Hidden'
		]);
		expect(await listWorkEntries(db, { employmentId: employment.id })).toHaveLength(2);
	});

	it('updates the entry and replaces skills', async () => {
		const { db, employment, redis } = await setup();
		const python = await createSkill(db, {
			name: 'Python',
			groupName: 'Languages',
			aliases: [],
			isPrimary: true,
			includeInResume: true,
			sortOrder: 0
		});
		const created = await createWorkEntry(db, {
			employmentId: employment.id,
			title: 'Entry',
			description: 'Description',
			categories: [],
			includeInResume: true,
			pinned: false,
			sortOrder: 0,
			skillIds: [redis.id],
			variants: []
		});

		const updated = await updateWorkEntry(db, created.id, {
			employmentId: employment.id,
			title: 'Updated',
			description: 'Updated description',
			categories: ['backend'],
			includeInResume: true,
			pinned: false,
			sortOrder: 0,
			skillIds: [python.id],
			variants: []
		});

		expect(updated?.title).toBe('Updated');
		expect(updated?.skills.map((skill) => skill.name)).toEqual(['Python']);
	});

	it('adds, updates, and deletes variants', async () => {
		const { db, employment } = await setup();
		const created = await createWorkEntry(db, {
			employmentId: employment.id,
			title: 'Entry',
			description: 'Description',
			categories: [],
			includeInResume: true,
			pinned: false,
			sortOrder: 0,
			skillIds: [],
			variants: []
		});

		const variant = await addBulletVariant(db, created.id, {
			label: 'long',
			text: 'A longer bullet',
			approved: false,
			sortOrder: 0
		});
		const approved = await updateBulletVariant(db, variant.id, { approved: true });
		expect(approved?.approved).toBe(true);

		await deleteBulletVariant(db, variant.id);
		expect((await getWorkEntry(db, created.id))?.variants).toHaveLength(0);
	});

	it('deletes entries directly and through employment cascade', async () => {
		const { db, employment } = await setup();
		const first = await createWorkEntry(db, {
			employmentId: employment.id,
			title: 'First',
			description: 'Description',
			categories: [],
			includeInResume: true,
			pinned: false,
			sortOrder: 0,
			skillIds: [],
			variants: []
		});
		await deleteWorkEntry(db, first.id);
		expect(await getWorkEntry(db, first.id)).toBeNull();

		await createWorkEntry(db, {
			employmentId: employment.id,
			title: 'Second',
			description: 'Description',
			categories: [],
			includeInResume: true,
			pinned: false,
			sortOrder: 0,
			skillIds: [],
			variants: []
		});
		await deleteEmployment(db, employment.id);
		expect(await listWorkEntries(db)).toHaveLength(0);
	});
});
