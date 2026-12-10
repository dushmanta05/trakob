import type { z } from 'zod';

export function formatZodErrors(error: z.ZodError): Record<string, string> {
	const errors: Record<string, string> = {};

	for (const issue of error.issues) {
		const key = issue.path.length > 0 ? issue.path.join('.') : 'form';
		errors[key] ??= issue.message;
	}

	return errors;
}
