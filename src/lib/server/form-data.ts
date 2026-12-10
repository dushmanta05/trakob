export function formString(data: FormData, key: string): string {
	const value = data.get(key);
	return typeof value === 'string' ? value.trim() : '';
}

export function formOptionalString(data: FormData, key: string): string | undefined {
	const value = formString(data, key);
	return value.length > 0 ? value : undefined;
}

export function formBoolean(data: FormData, key: string): boolean {
	const value = data.get(key);
	return value === 'on' || value === 'true' || value === '1';
}

export function formNumber(data: FormData, key: string, fallback = 0): number {
	const value = Number(formString(data, key));
	return Number.isFinite(value) ? value : fallback;
}

export function formCsv(data: FormData, key: string): string[] {
	return formString(data, key)
		.split(',')
		.map((value) => value.trim())
		.filter(Boolean);
}

export function formIds(data: FormData, key: string): string[] {
	return data
		.getAll(key)
		.filter((value): value is string => typeof value === 'string' && value.length > 0);
}

export function formJson(data: FormData, key: string): unknown {
	const value = formString(data, key);
	if (!value) return [];
	try {
		return JSON.parse(value);
	} catch {
		return null;
	}
}
