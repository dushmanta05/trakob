import type { EmploymentInput } from '../../schemas/employments.js';
import type { ProfileInput } from '../../schemas/profile.js';
import type { SkillInput } from '../../schemas/skills.js';
import type { Database } from './client.js';
import { createEmployment, listEmployments } from './queries/employments.js';
import { getProfile, saveProfile } from './queries/profile.js';
import { createSkill, listSkills } from './queries/skills.js';
import { createWorkEntry, listWorkEntries } from './queries/work-entries.js';

export type SeedResult = {
	profile: number;
	skills: number;
	employments: number;
	workEntries: number;
};

const seedProfile: ProfileInput = {
	fullName: 'Dushmanta Behera',
	phone: '(+91) 9556515251',
	email: 'dushmanta0511@gmail.com',
	githubUrl: 'https://github.com/dushmanta05',
	linkedinUrl: 'https://www.linkedin.com/in/dushmanta-behera',
	portfolioUrl: 'https://dushmanta.dev',
	location: undefined,
	education: [
		{
			institution: 'VSSUT, Burla',
			location: 'Burla, Odisha',
			degree: 'Bachelor of Technology in Electrical Engineering',
			startYear: 2015,
			endYear: 2019
		}
	],
	otherActivities: [
		{
			label: 'Open Source Contributions',
			description: 'Contributed to repositories like Brave, LangChain, and Stanford NLP.',
			url: 'https://dushmanta.dev/oss-contributions'
		},
		{
			label: 'Technical Blogging',
			description: 'Write about things I learn and build to help others.',
			url: 'https://dushmanta.dev/blog'
		}
	]
};

const seedSkills: SkillInput[] = [
	{
		name: 'Python',
		groupName: 'Languages',
		aliases: ['py'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 0
	},
	{
		name: 'JavaScript',
		groupName: 'Languages',
		aliases: ['js'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 1
	},
	{
		name: 'TypeScript',
		groupName: 'Languages',
		aliases: ['ts'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 2
	},
	{
		name: 'HTML/CSS',
		groupName: 'Languages',
		aliases: ['html', 'css'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 3
	},
	{
		name: 'PHP',
		groupName: 'Languages',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 4
	},
	{
		name: 'Markdown',
		groupName: 'Languages',
		aliases: ['md'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 5
	},

	{
		name: 'FastAPI',
		groupName: 'Frameworks & Libraries',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 0
	},
	{
		name: 'Node.js',
		groupName: 'Frameworks & Libraries',
		aliases: ['node', 'nodejs'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 1
	},
	{
		name: 'NestJS',
		groupName: 'Frameworks & Libraries',
		aliases: ['nest'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 2
	},
	{
		name: 'React',
		groupName: 'Frameworks & Libraries',
		aliases: ['reactjs'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 3
	},
	{
		name: 'Next.js',
		groupName: 'Frameworks & Libraries',
		aliases: ['next', 'nextjs'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 4
	},
	{
		name: 'Tailwind',
		groupName: 'Frameworks & Libraries',
		aliases: ['tailwindcss'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 5
	},
	{
		name: 'Laravel',
		groupName: 'Frameworks & Libraries',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 6
	},
	{
		name: 'GraphQL',
		groupName: 'Frameworks & Libraries',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 7
	},
	{
		name: 'Astro',
		groupName: 'Frameworks & Libraries',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 8
	},
	{
		name: 'WordPress',
		groupName: 'Frameworks & Libraries',
		aliases: [],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 20
	},
	{
		name: 'WooCommerce',
		groupName: 'Frameworks & Libraries',
		aliases: [],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 21
	},
	{
		name: 'Shopify',
		groupName: 'Frameworks & Libraries',
		aliases: [],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 22
	},
	{
		name: 'Docling',
		groupName: 'Frameworks & Libraries',
		aliases: [],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 23
	},
	{
		name: 'Kreuzberg',
		groupName: 'Frameworks & Libraries',
		aliases: [],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 24
	},
	{
		name: 'Unstructured',
		groupName: 'Frameworks & Libraries',
		aliases: [],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 25
	},
	{
		name: 'Hugging Face',
		groupName: 'Frameworks & Libraries',
		aliases: ['hf'],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 26
	},

	{
		name: 'PostgreSQL',
		groupName: 'Databases',
		aliases: ['postgres', 'pg'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 0
	},
	{
		name: 'MongoDB',
		groupName: 'Databases',
		aliases: ['mongo'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 1
	},
	{
		name: 'pgvector',
		groupName: 'Databases',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 2
	},
	{
		name: 'MySQL',
		groupName: 'Databases',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 3
	},
	{
		name: 'Redis',
		groupName: 'Databases',
		aliases: [],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 20
	},

	{
		name: 'Claude Code',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 0
	},
	{
		name: 'Antigravity CLI',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 1
	},
	{
		name: 'OpenCode',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 2
	},
	{
		name: 'Git',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 3
	},
	{
		name: 'GitHub',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 4
	},
	{
		name: 'GitHub Actions',
		groupName: 'Tools & Platforms',
		aliases: ['gh actions', 'actions'],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 5
	},
	{
		name: 'Docker',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 6
	},
	{
		name: 'GitLab',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 7
	},
	{
		name: 'VPS',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 8
	},
	{
		name: 'Nginx',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 9
	},
	{
		name: 'Caddy',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 10
	},
	{
		name: 'Celery',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: true,
		includeInResume: true,
		sortOrder: 11
	},
	{
		name: 'SAML',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 20
	},
	{
		name: 'Gemini',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 21
	},
	{
		name: 'Amazon Bedrock',
		groupName: 'Tools & Platforms',
		aliases: ['bedrock'],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 22
	},
	{
		name: 'OpenRouter',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 23
	},
	{
		name: 'Flower',
		groupName: 'Tools & Platforms',
		aliases: [],
		isPrimary: false,
		includeInResume: false,
		sortOrder: 24
	}
];

const seedEmployments: EmploymentInput[] = [
	{
		company: 'HyScaler',
		title: 'SDE-1',
		startDate: '2025-08-01',
		endDate: undefined,
		location: undefined,
		sortOrder: 0
	},
	{
		company: 'HyScaler',
		title: 'Junior Software Developer',
		startDate: '2024-08-01',
		endDate: '2025-07-31',
		location: undefined,
		sortOrder: 1
	},
	{
		company: 'HyScaler',
		title: 'Software Developer Apprentice',
		startDate: '2024-01-01',
		endDate: '2024-07-31',
		location: undefined,
		sortOrder: 2
	},
	{
		company: 'Infophy',
		title: 'Frontend Developer Intern',
		startDate: '2023-09-01',
		endDate: '2024-01-31',
		location: undefined,
		sortOrder: 3
	},
	{
		company: 'Invicta Ltd',
		title: 'Frontend Developer',
		startDate: '2023-12-01',
		endDate: '2024-03-31',
		location: undefined,
		sortOrder: 4
	}
];

type SeedWorkEntry = {
	employmentKey: string;
	title: string;
	bullet: string;
	categories: string[];
	skillNames: string[];
};

const seedWorkEntries: SeedWorkEntry[] = [
	{
		employmentKey: 'HyScaler|SDE-1',
		title: 'RAG microservice',
		bullet:
			'Developed a RAG microservice using Postgres + pgvector, achieving 75–80% improvement in context-aware responses.',
		categories: ['ai', 'rag', 'backend'],
		skillNames: ['Python', 'PostgreSQL', 'pgvector']
	},
	{
		employmentKey: 'HyScaler|SDE-1',
		title: 'Document extraction pipeline',
		bullet:
			'Implemented document extraction pipeline using Docling, Kreuzberg, and Unstructured with Hugging Face embeddings, achieving 90% similarity in semantic search.',
		categories: ['ai', 'data-pipeline'],
		skillNames: ['Python', 'Docling', 'Kreuzberg', 'Unstructured', 'Hugging Face']
	},
	{
		employmentKey: 'HyScaler|SDE-1',
		title: 'Celery document processing',
		bullet:
			'Configured Celery with Redis for offloading document processing, enabling parallel extraction and optimized resource usage; integrated Flower for task monitoring.',
		categories: ['backend', 'async', 'infra'],
		skillNames: ['Celery', 'Redis', 'Python', 'Flower']
	},
	{
		employmentKey: 'HyScaler|SDE-1',
		title: 'FastAPI extraction APIs',
		bullet:
			'Built and deployed FastAPI backend microservices exposing RESTful APIs for the document text-extraction pipeline, cutting manual review time by 50%.',
		categories: ['backend', 'api'],
		skillNames: ['FastAPI', 'Python']
	},
	{
		employmentKey: 'HyScaler|SDE-1',
		title: 'Redis aggregated cache',
		bullet:
			'Designed an aggregated cache layer using Redis HSET/ZSET data structures in place of standard key-value caching, cutting cache lookup time by 40%.',
		categories: ['backend', 'performance', 'caching'],
		skillNames: ['Redis']
	},
	{
		employmentKey: 'HyScaler|SDE-1',
		title: 'SAML SSO',
		bullet:
			'Implemented SAML-based Single Sign-On (SSO) to authenticate users into a partner health-service platform via IdP-issued assertions, removing the need for separate credential entry.',
		categories: ['security', 'auth', 'integration'],
		skillNames: ['SAML']
	},
	{
		employmentKey: 'HyScaler|Junior Software Developer',
		title: 'MongoDB prescription queries',
		bullet:
			'Improved query performance using MongoDB aggregation pipelines on a large prescription dataset, implementing pagination to eliminate load timeouts.',
		categories: ['backend', 'performance', 'database'],
		skillNames: ['MongoDB', 'Node.js']
	},
	{
		employmentKey: 'HyScaler|Junior Software Developer',
		title: 'Cron membership workflows',
		bullet:
			'Automated monthly emails and membership workflows via cron jobs, using Node.js worker threads to parse and process large-scale CSV data, removing manual processes and achieving 100% uptime.',
		categories: ['backend', 'automation'],
		skillNames: ['Node.js']
	},
	{
		employmentKey: 'HyScaler|Junior Software Developer',
		title: 'AI provider integration',
		bullet:
			'Integrated Gemini, Amazon Bedrock, and OpenRouter with structured data output for downstream processing.',
		categories: ['ai', 'integration'],
		skillNames: ['Gemini', 'Amazon Bedrock', 'OpenRouter']
	},
	{
		employmentKey: 'HyScaler|Junior Software Developer',
		title: 'ADP Marketplace listing',
		bullet:
			'Built and deployed a microservice to list application on ADP Marketplace, enabling employer lifecycle management, bringing 25 new employers.',
		categories: ['backend', 'integration'],
		skillNames: ['Node.js']
	},
	{
		employmentKey: 'HyScaler|Junior Software Developer',
		title: 'GitHub webhook CI/CD',
		bullet:
			'Set up a lightweight CI/CD pipeline using GitHub webhooks to automatically deploy projects to a VPS on every push, eliminating manual deployment steps.',
		categories: ['devops', 'automation'],
		skillNames: ['Git', 'GitHub', 'VPS']
	},
	{
		employmentKey: 'HyScaler|Software Developer Apprentice',
		title: 'Spatie roles and Laravel queues',
		bullet:
			'Implemented Spatie Role-Permission package and configured Laravel jobs/queues for scalable role management and background API processing in CRM.',
		categories: ['backend', 'auth'],
		skillNames: ['Laravel', 'PHP']
	},
	{
		employmentKey: 'HyScaler|Software Developer Apprentice',
		title: 'GraphQL endpoints',
		bullet:
			'Integrated GraphQL endpoints for flexible querying and improved client-server communication.',
		categories: ['backend', 'api'],
		skillNames: ['GraphQL']
	},
	{
		employmentKey: 'Infophy|Frontend Developer Intern',
		title: 'WordPress and WooCommerce pages',
		bullet:
			'Designed responsive landing and product pages for a multi-vendor WordPress + WooCommerce e-commerce platform, improving product display and search speed.',
		categories: ['frontend', 'ecommerce'],
		skillNames: ['WordPress', 'WooCommerce', 'HTML/CSS']
	},
	{
		employmentKey: 'Invicta Ltd|Frontend Developer',
		title: 'Shopify GraphQL integration',
		bullet: 'Integrated Shopify GraphQL APIs for product data and checkout functions.',
		categories: ['frontend', 'ecommerce', 'integration'],
		skillNames: ['GraphQL', 'Shopify']
	}
];

export async function seedDatabase(db: Database): Promise<SeedResult> {
	const result: SeedResult = { profile: 0, skills: 0, employments: 0, workEntries: 0 };

	if (!(await getProfile(db))) {
		await saveProfile(db, seedProfile);
		result.profile = 1;
	}

	let skills = await listSkills(db);
	if (skills.length === 0) {
		for (const skill of seedSkills) {
			await createSkill(db, skill);
		}
		result.skills = seedSkills.length;
		skills = await listSkills(db);
	}

	let employments = await listEmployments(db);
	if (employments.length === 0) {
		for (const employment of seedEmployments) {
			await createEmployment(db, employment);
		}
		result.employments = seedEmployments.length;
		employments = await listEmployments(db);
	}

	const existingEntries = await listWorkEntries(db);
	if (existingEntries.length === 0) {
		const skillByName = new Map(skills.map((skill) => [skill.name, skill.id]));
		const employmentByKey = new Map(
			employments.map((employment) => [`${employment.company}|${employment.title}`, employment.id])
		);

		for (const [index, entry] of seedWorkEntries.entries()) {
			const employmentId = employmentByKey.get(entry.employmentKey);
			if (!employmentId) {
				throw new Error(`Seed employment not found: ${entry.employmentKey}`);
			}

			const skillIds = entry.skillNames.map((name) => {
				const skillId = skillByName.get(name);
				if (!skillId) throw new Error(`Seed skill not found: ${name}`);
				return skillId;
			});

			await createWorkEntry(db, {
				employmentId,
				title: entry.title,
				description: entry.bullet,
				impact: undefined,
				originalBullet: entry.bullet,
				categories: entry.categories,
				includeInResume: true,
				pinned: false,
				sortOrder: index,
				skillIds,
				variants: []
			});
		}

		result.workEntries = seedWorkEntries.length;
	}

	return result;
}
