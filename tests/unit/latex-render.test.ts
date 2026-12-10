import { describe, expect, it } from 'vitest';

import { resumeDataSchema, type ResumeData } from '#lib/schemas/resume.js';
import { renderResume } from '#lib/server/latex/render.js';

const fixture: ResumeData = resumeDataSchema.parse({
	profile: {
		fullName: 'Dushmanta Behera',
		phone: '(+91) 9556515251',
		email: 'dushmanta0511@gmail.com',
		githubUrl: 'https://github.com/dushmanta05',
		linkedinUrl: 'https://www.linkedin.com/in/dushmanta-behera',
		portfolioUrl: 'https://dushmanta.dev'
	},
	employments: [
		{
			employmentId: '00000000-0000-4000-8000-000000000001',
			company: 'HyScaler',
			title: 'SDE-1',
			startDate: '2025-08-01',
			endDate: null,
			bullets: [
				{
					entryId: '00000000-0000-4000-8000-000000000101',
					text: 'Developed a RAG microservice using Postgres + pgvector, achieving 75–80% improvement in context-aware responses.',
					techUsed: ['PostgreSQL', 'pgvector']
				},
				{
					entryId: '00000000-0000-4000-8000-000000000102',
					text: 'Designed an aggregated cache layer using Redis HSET/ZSET data structures, cutting cache lookup time by 40%.',
					techUsed: ['Redis']
				}
			]
		},
		{
			employmentId: '00000000-0000-4000-8000-000000000002',
			company: 'HyScaler',
			title: 'Junior Software Developer',
			startDate: '2024-08-01',
			endDate: '2025-07-31',
			bullets: [
				{
					entryId: '00000000-0000-4000-8000-000000000103',
					text: 'Improved query performance using MongoDB aggregation pipelines.',
					techUsed: ['MongoDB']
				}
			]
		},
		{
			employmentId: '00000000-0000-4000-8000-000000000003',
			company: 'Infophy',
			title: 'Frontend Developer Intern',
			startDate: '2023-09-01',
			endDate: '2024-01-31',
			bullets: [
				{
					entryId: '00000000-0000-4000-8000-000000000104',
					text: 'Designed responsive landing and product pages.',
					techUsed: []
				}
			]
		}
	],
	skills: [
		{ group: 'Languages', skills: ['Python', 'TypeScript', 'HTML/CSS'] },
		{ group: 'Databases', skills: ['PostgreSQL', 'pgvector'] }
	],
	activities: [
		{
			label: 'Open Source Contributions',
			description: 'Contributed to repositories like Brave, LangChain, and Stanford NLP.',
			url: 'https://dushmanta.dev/oss-contributions'
		}
	],
	education: [
		{
			institution: 'VSSUT, Burla',
			location: 'Burla, Odisha',
			degree: 'Bachelor of Technology in Electrical Engineering',
			startYear: 2015,
			endYear: 2019
		}
	]
});

describe('renderResume', () => {
	it('renders the seeded resume to a matching document', () => {
		expect(renderResume(fixture)).toMatchSnapshot();
	});

	it('keeps the section order from the reference resume', () => {
		const source = renderResume(fixture);
		const positions = ['WORK EXPERIENCE', 'TECHNICAL SKILLS', 'OTHER ACTIVITIES', 'EDUCATION'].map(
			(title) => source.indexOf(`\\section{${title}}`)
		);

		expect(positions.every((position) => position >= 0)).toBe(true);
		expect(positions).toEqual([...positions].sort((a, b) => a - b));
	});

	it('groups consecutive roles at the same company under one company heading', () => {
		const source = renderResume(fixture);

		expect(source.match(/\\resumeCompany\{HyScaler\}/g)).toHaveLength(1);
		expect(source).toContain('\\resumeRole{SDE-1}{}');
		expect(source).toContain('\\resumeRole{Junior Software Developer}{Aug 2024 -- July 2025}');
	});

	it('formats dates with the reference month abbreviations', () => {
		const source = renderResume(fixture);

		expect(source).toContain('\\resumeCompany{HyScaler}{Aug 2025 -- Present}');
		expect(source).toContain('\\resumeCompany{Infophy}{Sept 2023 -- Jan 2024}');
		expect(source).toContain('\\resumeEducation{VSSUT, Burla}{2015 -- 2019}');
	});

	it('escapes user text and typographic characters', () => {
		const data = resumeDataSchema.parse({
			...fixture,
			profile: { ...fixture.profile, fullName: 'A & B % C' },
			employments: [
				{
					...fixture.employments[0],
					bullets: [
						{
							entryId: '00000000-0000-4000-8000-000000000101',
							text: 'Cut cost by 50% with {unsafe} \\input{x} — fast',
							techUsed: []
						}
					]
				}
			]
		});
		const source = renderResume(data);

		expect(source).toContain('A \\& B \\% C');
		expect(source).toContain(
			'Cut cost by 50\\% with \\{unsafe\\} \\textbackslash{}input\\{x\\} --- fast'
		);
		expect(source).not.toContain('\\input{x}');
	});

	it('omits optional sections when they are empty', () => {
		const source = renderResume(
			resumeDataSchema.parse({ ...fixture, activities: [], education: [], skills: [] })
		);

		expect(source).not.toContain('\\section{TECHNICAL SKILLS}');
		expect(source).not.toContain('\\section{OTHER ACTIVITIES}');
		expect(source).not.toContain('\\section{EDUCATION}');
	});

	it('rejects invalid resume data', () => {
		expect(() =>
			resumeDataSchema.parse({
				...fixture,
				employments: [{ ...fixture.employments[0], employmentId: 'not-a-uuid', bullets: [] }]
			})
		).toThrow();
	});
});
