import { fail } from '@sveltejs/kit';
import { z } from 'zod';

import { employmentInputSchema } from '#lib/schemas/employments.js';
import { bulletVariantInputSchema, workEntryInputSchema } from '#lib/schemas/work-entries.js';
import { getDb } from '#lib/server/db/client.js';
import {
	createEmployment,
	deleteEmployment,
	listEmployments,
	updateEmployment
} from '#lib/server/db/queries/employments.js';
import { listSkills } from '#lib/server/db/queries/skills.js';
import {
	addBulletVariant,
	createWorkEntry,
	deleteBulletVariant,
	deleteWorkEntry,
	listWorkEntries,
	updateBulletVariant,
	updateWorkEntry
} from '#lib/server/db/queries/work-entries.js';
import {
	formBoolean,
	formCsv,
	formIds,
	formNumber,
	formOptionalString,
	formString
} from '#lib/server/form-data.js';
import { formatZodErrors } from '#lib/server/validation.js';
import type { Actions, PageServerLoad } from './$types';

const uuid = z.uuid();

function employmentInput(data: FormData) {
	return employmentInputSchema.safeParse({
		company: formString(data, 'company'),
		title: formString(data, 'title'),
		startDate: formString(data, 'startDate'),
		endDate: formOptionalString(data, 'endDate'),
		location: formOptionalString(data, 'location'),
		sortOrder: formNumber(data, 'sortOrder')
	});
}

function workEntryInput(data: FormData) {
	return workEntryInputSchema.safeParse({
		employmentId: formString(data, 'employmentId'),
		title: formString(data, 'title'),
		description: formString(data, 'description'),
		impact: formOptionalString(data, 'impact'),
		originalBullet: formOptionalString(data, 'originalBullet'),
		categories: formCsv(data, 'categories'),
		includeInResume: formBoolean(data, 'includeInResume'),
		pinned: formBoolean(data, 'pinned'),
		sortOrder: formNumber(data, 'sortOrder'),
		skillIds: formIds(data, 'skillIds'),
		variants: []
	});
}

export const load: PageServerLoad = async () => {
	const db = getDb();
	const [employments, entries, skills] = await Promise.all([
		listEmployments(db),
		listWorkEntries(db),
		listSkills(db)
	]);

	return { employments, entries, skills };
};

export const actions: Actions = {
	createEmployment: async ({ request }) => {
		const parsed = employmentInput(await request.formData());
		if (!parsed.success) {
			return fail(400, { action: 'createEmployment', errors: formatZodErrors(parsed.error) });
		}

		await createEmployment(getDb(), parsed.data);
		return { action: 'createEmployment', success: 'Role added.' };
	},

	updateEmployment: async ({ request }) => {
		const data = await request.formData();
		const id = uuid.safeParse(formString(data, 'id'));
		const parsed = employmentInput(data);

		if (!id.success || !parsed.success) {
			return fail(400, {
				action: 'updateEmployment',
				errors: {
					...(!parsed.success ? formatZodErrors(parsed.error) : {}),
					...(!id.success ? { id: 'Invalid role id.' } : {})
				}
			});
		}

		const updated = await updateEmployment(getDb(), id.data, parsed.data);
		if (!updated)
			return fail(404, { action: 'updateEmployment', errors: { form: 'Role not found.' } });

		return { action: 'updateEmployment', success: 'Role updated.' };
	},

	deleteEmployment: async ({ request }) => {
		const data = await request.formData();
		const id = uuid.safeParse(formString(data, 'id'));

		if (!id.success) {
			return fail(400, { action: 'deleteEmployment', errors: { id: 'Invalid role id.' } });
		}

		await deleteEmployment(getDb(), id.data);
		return { action: 'deleteEmployment', success: 'Role deleted.' };
	},

	createEntry: async ({ request }) => {
		const parsed = workEntryInput(await request.formData());
		if (!parsed.success) {
			return fail(400, { action: 'createEntry', errors: formatZodErrors(parsed.error) });
		}

		await createWorkEntry(getDb(), parsed.data);
		return { action: 'createEntry', success: 'Work entry added.' };
	},

	updateEntry: async ({ request }) => {
		const data = await request.formData();
		const id = uuid.safeParse(formString(data, 'id'));
		const parsed = workEntryInput(data);

		if (!id.success || !parsed.success) {
			return fail(400, {
				action: 'updateEntry',
				errors: {
					...(!parsed.success ? formatZodErrors(parsed.error) : {}),
					...(!id.success ? { id: 'Invalid work entry id.' } : {})
				}
			});
		}

		const updated = await updateWorkEntry(getDb(), id.data, parsed.data);
		if (!updated)
			return fail(404, { action: 'updateEntry', errors: { form: 'Work entry not found.' } });

		return { action: 'updateEntry', success: 'Work entry updated.' };
	},

	deleteEntry: async ({ request }) => {
		const data = await request.formData();
		const id = uuid.safeParse(formString(data, 'id'));

		if (!id.success) {
			return fail(400, { action: 'deleteEntry', errors: { id: 'Invalid work entry id.' } });
		}

		await deleteWorkEntry(getDb(), id.data);
		return { action: 'deleteEntry', success: 'Work entry deleted.' };
	},

	addVariant: async ({ request }) => {
		const data = await request.formData();
		const workEntryId = uuid.safeParse(formString(data, 'workEntryId'));
		const parsed = bulletVariantInputSchema.safeParse({
			label: formString(data, 'label'),
			text: formString(data, 'text'),
			approved: false,
			sortOrder: formNumber(data, 'sortOrder')
		});

		if (!workEntryId.success || !parsed.success) {
			return fail(400, {
				action: 'addVariant',
				errors: {
					...(!parsed.success ? formatZodErrors(parsed.error) : {}),
					...(!workEntryId.success ? { workEntryId: 'Invalid work entry id.' } : {})
				}
			});
		}

		await addBulletVariant(getDb(), workEntryId.data, parsed.data);
		return { action: 'addVariant', success: 'Bullet variant added.' };
	},

	updateVariant: async ({ request }) => {
		const data = await request.formData();
		const id = uuid.safeParse(formString(data, 'id'));

		if (!id.success) {
			return fail(400, { action: 'updateVariant', errors: { id: 'Invalid variant id.' } });
		}

		await updateBulletVariant(getDb(), id.data, {
			approved: formBoolean(data, 'approved')
		});

		return { action: 'updateVariant', success: 'Variant updated.' };
	},

	deleteVariant: async ({ request }) => {
		const data = await request.formData();
		const id = uuid.safeParse(formString(data, 'id'));

		if (!id.success) {
			return fail(400, { action: 'deleteVariant', errors: { id: 'Invalid variant id.' } });
		}

		await deleteBulletVariant(getDb(), id.data);
		return { action: 'deleteVariant', success: 'Variant deleted.' };
	}
};
