export type GuardInput = {
	pathname: string;
	search: string;
	method: string;
	hasSession: boolean;
	isOwner: boolean;
};

export type GuardDecision =
	| { type: 'allow' }
	| { type: 'redirect'; location: string }
	| { type: 'unauthorized' }
	| { type: 'forbidden' };

function isApiPath(pathname: string): boolean {
	return pathname === '/api' || pathname.startsWith('/api/');
}

function isPublicPath(pathname: string): boolean {
	if (pathname === '/login') return true;
	if (pathname === '/api/health') return true;
	if (pathname === '/api/auth' || pathname.startsWith('/api/auth/')) return true;
	if (pathname === '/api/extension' || pathname.startsWith('/api/extension/')) return true;
	if (pathname.startsWith('/_app/')) return true;
	if (pathname === '/favicon.ico' || pathname === '/favicon.svg') return true;
	if (pathname === '/robots.txt') return true;

	return false;
}

export function evaluateAuthGuard(input: GuardInput): GuardDecision {
	if (isPublicPath(input.pathname)) return { type: 'allow' };

	if (!input.hasSession) {
		if (isApiPath(input.pathname)) return { type: 'unauthorized' };

		const target = `${input.pathname}${input.search}`;
		return {
			type: 'redirect',
			location: `/login?redirectTo=${encodeURIComponent(target)}`
		};
	}

	if (!input.isOwner) {
		if (isApiPath(input.pathname)) return { type: 'forbidden' };
		return { type: 'redirect', location: '/login?error=not_owner' };
	}

	return { type: 'allow' };
}

export function safeRedirectTo(value: string | null | undefined): string {
	if (!value || !value.startsWith('/') || value.startsWith('//')) return '/';

	return value;
}
