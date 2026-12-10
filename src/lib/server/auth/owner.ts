function normalizeEmail(value: string | null | undefined): string | null {
	if (!value) return null;
	const normalized = value.trim().toLowerCase();
	return normalized.length > 0 ? normalized : null;
}

export function isOwnerEmail(
	email: string | null | undefined,
	ownerEmail: string | null | undefined
): boolean {
	const normalizedEmail = normalizeEmail(email);
	const normalizedOwner = normalizeEmail(ownerEmail);

	return Boolean(normalizedEmail && normalizedOwner && normalizedEmail === normalizedOwner);
}
