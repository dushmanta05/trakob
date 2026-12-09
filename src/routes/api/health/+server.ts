import { checkHealth } from '#lib/server/health.js';

export async function GET() {
	const report = await checkHealth();

	return Response.json(report, { status: report.status === 'ok' ? 200 : 503 });
}
