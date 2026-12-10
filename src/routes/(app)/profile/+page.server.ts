import { fail } from '@sveltejs/kit';
import { z } from 'zod';

import { profileInputSchema } from '#lib/schemas/profile.js';
import { skillInputSchema } from '#lib/schemas/skills.js';
import { getDb } from '#lib/server/db/client.js';
import { getProfile, saveProfile } from '#lib/server/db/queries/profile.js';
import {
	createSkill,
	deleteSkill,
	listSkills,
	updateSkill
} from '#lib/server/db/queries/skills.js';
import {
	formBoolean,
	formCsv,
	formJson,
	formNumber,
	formOptionalString,
	formString
} from '#lib/server/form-data.js';
import { formatZodErrors } from '#lib/server/validation.js';
import type { Actions, PageServerLoad } from './$types';

const uuid = z.uuid();

function skillInput(data: FormData) {
	return skillInputSchema.safeParse({
		name: formString(data, 'name'),
		groupName: formString(data, 'groupName'),
		aliases: formCsv(data, 'aliases'),
		isPrimary: formBoolean(data, 'isPrimary'),
		includeInResume: formBoolean(data, 'includeInResume'),
		sortOrder: formNumber(data, 'sortOrder')
	});
}

export const load: PageServerLoad = async () => {
	const db = getDb();
	const [profile, skills] = await Promise.all([getProfile(db), listSkills(db)]);

	return { profile, skills };
};

export const actions: Actions = {
	saveProfile: async ({ request }) => {
		const data = await request.formData();
		const parsed = profileInputSchema.safeParse({
			fullName: formString(data, 'fullName'),
			phone: formOptionalString(data, 'phone'),
			email: formOptionalString(data, 'email'),
			githubUrl: formOptionalString(data, 'githubUrl'),
			linkedinUrl: formOptionalString(data, 'linkedinUrl'),
			portfolioUrl: formOptionalString(data, 'portfolioUrl'),
			location: formOptionalString(data, 'location'),
			education: formJson(data, 'education'),
			otherActivities: formJson(data, 'otherActivities')
		});

		if (!parsed.success) {
			return fail(400, { action: 'saveProfile', errors: formatZodErrors(parsed.error) });
		}

		await saveProfile(getDb(), parsed.data);
		return { action: 'saveProfile', success: 'Profile saved.' };
	},

	createSkill: async ({ request }) => {
		const parsed = skillInput(await request.formData());
		if (!parsed.success) {
			return fail(400, { action: 'createSkill', errors: formatZodErrors(parsed.error) });
		}

		try {
			await createSkill(getDb(), parsed.data);
		} catch {
			return fail(400, {
				action: 'createSkill',
				errors: { name: 'A skill with that name already exists.' }
			});
		}

		return { action: 'createSkill', success: 'Skill added.' };
	},

	updateSkill: async ({ request }) => {
		const data = await request.formData();
		const id = uuid.safeParse(formString(data, 'id'));
		const parsed = skillInput(data);

		if (!id.success || !parsed.success) {
			return fail(400, {
				action: 'updateSkill',
				errors: {
					...(!parsed.success ? formatZodErrors(parsed.error) : {}),
					...(!id.success ? { id: 'Invalid skill id.' } : {})
				}
			});
		}

		try {
			const updated = await updateSkill(getDb(), id.data, parsed.data);
			if (!updated)
				return fail(404, { action: 'updateSkill', errors: { form: 'Skill not found.' } });
		} catch {
			return fail(400, {
				action: 'updateSkill',
				errors: { name: 'A skill with that name already exists.' }
			});
		}

		return { action: 'updateSkill', success: 'Skill updated.' };
	},

	deleteSkill: async ({ request }) => {
		const data = await request.formData();
		const id = uuid.safeParse(formString(data, 'id'));

		if (!id.success) {
			return fail(400, { action: 'deleteSkill', errors: { id: 'Invalid skill id.' } });
		}

		await deleteSkill(getDb(), id.data);
		return { action: 'deleteSkill', success: 'Skill deleted.' };
	}
};
