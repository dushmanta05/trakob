import { describe, expect, it } from 'vitest';

import { getDb } from '#lib/server/db/client.js';
import { seedDatabase } from '#lib/server/db/seed.js';
import { getProfile } from '#lib/server/db/queries/profile.js';
import { listSkills } from '#lib/server/db/queries/skills.js';
import { listEmployments } from '#lib/server/db/queries/employments.js';
import { listWorkEntries } from '#lib/server/db/queries/work-entries.js';

const expectedBullets = [
	'Developed a RAG microservice using Postgres + pgvector, achieving 75–80% improvement in context-aware responses.',
	'Implemented document extraction pipeline using Docling, Kreuzberg, and Unstructured with Hugging Face embeddings, achieving 90% similarity in semantic search.',
	'Configured Celery with Redis for offloading document processing, enabling parallel extraction and optimized resource usage; integrated Flower for task monitoring.',
	'Built and deployed FastAPI backend microservices exposing RESTful APIs for the document text-extraction pipeline, cutting manual review time by 50%.',
	'Designed an aggregated cache layer using Redis HSET/ZSET data structures in place of standard key-value caching, cutting cache lookup time by 40%.',
	'Implemented SAML-based Single Sign-On (SSO) to authenticate users into a partner health-service platform via IdP-issued assertions, removing the need for separate credential entry.',
	'Improved query performance using MongoDB aggregation pipelines on a large prescription dataset, implementing pagination to eliminate load timeouts.',
	'Automated monthly emails and membership workflows via cron jobs, using Node.js worker threads to parse and process large-scale CSV data, removing manual processes and achieving 100% uptime.',
	'Integrated Gemini, Amazon Bedrock, and OpenRouter with structured data output for downstream processing.',
	'Built and deployed a microservice to list application on ADP Marketplace, enabling employer lifecycle management, bringing 25 new employers.',
	'Set up a lightweight CI/CD pipeline using GitHub webhooks to automatically deploy projects to a VPS on every push, eliminating manual deployment steps.',
	'Implemented Spatie Role-Permission package and configured Laravel jobs/queues for scalable role management and background API processing in CRM.',
	'Integrated GraphQL endpoints for flexible querying and improved client-server communication.',
	'Designed responsive landing and product pages for a multi-vendor WordPress + WooCommerce e-commerce platform, improving product display and search speed.',
	'Integrated Shopify GraphQL APIs for product data and checkout functions.'
];

describe('resume seed', () => {
	it('seeds the profile, skills, employments, and exact resume bullets', async () => {
		const db = getDb();
		const result = await seedDatabase(db);

		expect(result).toMatchObject({
			profile: 1,
			skills: 44,
			employments: 5,
			workEntries: 15
		});

		expect((await getProfile(db))?.fullName).toBe('Dushmanta Behera');
		expect(await listSkills(db)).toHaveLength(44);
		expect(await listEmployments(db)).toHaveLength(5);

		const entries = await listWorkEntries(db);
		expect(entries.map((entry) => entry.originalBullet)).toEqual(expectedBullets);
	});

	it('is idempotent and does not duplicate seed data', async () => {
		const db = getDb();
		await seedDatabase(db);
		const second = await seedDatabase(db);

		expect(second).toMatchObject({ profile: 0, skills: 0, employments: 0, workEntries: 0 });
		expect(await listWorkEntries(db)).toHaveLength(15);
	});
});
