import type { ResumeData, ResumeEmployment } from '../../schemas/resume.js';
import { escapeLatex, escapeLatexUrl } from './escape.js';

const months = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'May',
	'Jun',
	'July',
	'Aug',
	'Sept',
	'Oct',
	'Nov',
	'Dec'
];

const preamble = String.raw`\documentclass[a4paper,11pt]{article}

\usepackage[margin=0.5in]{geometry}
\usepackage{titlesec}
\usepackage{enumitem}
\usepackage[hidelinks]{hyperref}
\usepackage{xcolor}
\usepackage{fontawesome5}
\usepackage[T1]{fontenc}
\usepackage{lmodern}

\pagestyle{empty}
\raggedbottom
\raggedright
\setlength{\tabcolsep}{0in}
\setlength{\parindent}{0pt}

\titleformat{\section}{\large\bfseries}{}{0em}{}[\vspace{2pt}\hrule\vspace{6pt}]
\titlespacing*{\section}{0pt}{10pt}{2pt}

\newcommand{\resumeCompany}[2]{%
  \vspace{3pt}%
  \noindent\textbf{#1}\hfill\textit{#2}\par\vspace{-2pt}%
}

\newcommand{\resumeRole}[2]{%
  \noindent\textit{#1}\hfill\textit{#2}\par\vspace{-2pt}%
}

\newcommand{\resumeItemListStart}{%
  \begin{itemize}[leftmargin=0.2in,itemsep=0pt,parsep=0pt,topsep=1pt,partopsep=0pt,label=\textbullet]%
}

\newcommand{\resumeItemListEnd}{\end{itemize}\vspace{-2pt}}

\newcommand{\resumeItem}[1]{\item\small{#1}}

\newcommand{\resumeEducation}[4]{%
  \noindent\textbf{#1}\hfill\textit{#2}\par
  \noindent\textit{#3}\hfill\textit{#4}\par\vspace{2pt}%
}`;

function formatMonth(date: string): string {
	const [year, month] = date.split('-').map(Number);
	return `${months[month - 1]} ${year}`;
}

export function formatResumeDate(date: string | null | undefined): string {
	return date ? formatMonth(date) : 'Present';
}

export function formatResumeRange(startDate: string, endDate: string | null | undefined): string {
	return `${formatResumeDate(startDate)} -- ${formatResumeDate(endDate)}`;
}

function displayUrl(url: string): string {
	return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

function renderHeader(data: ResumeData): string {
	const { profile } = data;
	const parts: string[] = [];

	if (profile.phone) {
		parts.push(`\\faPhone*~${escapeLatex(profile.phone)}`);
	}

	if (profile.email) {
		parts.push(
			`\\faEnvelope~\\href{mailto:${escapeLatexUrl(profile.email)}}{${escapeLatex(profile.email)}}`
		);
	}

	if (profile.githubUrl) {
		parts.push(`\\faGithub~\\href{${escapeLatexUrl(profile.githubUrl)}}{${escapeLatex('GitHub')}}`);
	}

	if (profile.linkedinUrl) {
		parts.push(
			`\\faLinkedin~\\href{${escapeLatexUrl(profile.linkedinUrl)}}{${escapeLatex('LinkedIn')}}`
		);
	}

	if (profile.portfolioUrl) {
		parts.push(
			`\\faGlobe~\\href{${escapeLatexUrl(profile.portfolioUrl)}}{${escapeLatex('Portfolio')}}`
		);
	}

	const contactLine = parts.join(' \\ \\textbar{}\\ ');

	return String.raw`\begin{center}
  {\Huge\bfseries ${escapeLatex(profile.fullName)}}\\[3pt]
  {\small ${contactLine}}
\end{center}
\vspace{-4pt}`;
}

type EmploymentGroup = {
	company: string;
	employments: ResumeEmployment[];
};

function groupEmployments(employments: ResumeEmployment[]): EmploymentGroup[] {
	const groups: EmploymentGroup[] = [];

	for (const employment of employments) {
		const current = groups.at(-1);
		if (current && current.company === employment.company) {
			current.employments.push(employment);
			continue;
		}

		groups.push({ company: employment.company, employments: [employment] });
	}

	return groups;
}

function renderWorkExperience(employments: ResumeEmployment[]): string {
	if (employments.length === 0) return '';

	const body = groupEmployments(employments)
		.map((group) => {
			const [first, ...rest] = group.employments;
			const companyLine = `\\resumeCompany{${escapeLatex(group.company)}}{${formatResumeRange(first.startDate, first.endDate)}}`;
			const roles = [
				`\\resumeRole{${escapeLatex(first.title)}}{}`,
				...rest.map(
					(employment) =>
						`\\resumeRole{${escapeLatex(employment.title)}}{${formatResumeRange(employment.startDate, employment.endDate)}}`
				)
			];

			const roleBlocks = group.employments.map((employment, index) => {
				const roleLine = roles[index];
				const bulletBlock =
					employment.bullets.length > 0
						? [
								'\\resumeItemListStart',
								...employment.bullets.map((bullet) => `\\resumeItem{${escapeLatex(bullet.text)}}`),
								'\\resumeItemListEnd'
							].join('\n')
						: '';

				return [roleLine, bulletBlock].filter(Boolean).join('\n');
			});

			return [companyLine, ...roleBlocks].join('\n');
		})
		.join('\n');

	return `\\section{WORK EXPERIENCE}\n${body}`;
}

function renderSkills(skills: ResumeData['skills']): string {
	if (skills.length === 0) return '';

	const lines = skills.map(
		(group) =>
			`\\item \\small{\\textbf{${escapeLatex(group.group)}:} ${group.skills.map(escapeLatex).join(', ')}}`
	);

	return String.raw`\section{TECHNICAL SKILLS}
\begin{itemize}[leftmargin=0.2in,itemsep=0pt,parsep=0pt,topsep=1pt,partopsep=0pt,label=\textbullet]
${lines.join('\n')}
\end{itemize}`;
}

function renderActivities(activities: ResumeData['activities']): string {
	if (activities.length === 0) return '';

	const lines = activities.map((activity) => {
		const link = activity.url
			? ` -- \\href{${escapeLatexUrl(activity.url)}}{${escapeLatex(displayUrl(activity.url))}}`
			: '';

		return `\\item \\small{\\textbf{${escapeLatex(activity.label)}:} ${escapeLatex(activity.description)}${link}}`;
	});

	return String.raw`\section{OTHER ACTIVITIES}
\begin{itemize}[leftmargin=0.2in,itemsep=0pt,parsep=0pt,topsep=1pt,partopsep=0pt,label=\textbullet]
${lines.join('\n')}
\end{itemize}`;
}

function renderEducation(education: ResumeData['education']): string {
	if (education.length === 0) return '';

	const entries = education.map(
		(item) =>
			`\\resumeEducation{${escapeLatex(item.institution)}}{${item.startYear} -- ${item.endYear}}{${escapeLatex(item.degree)}}{${escapeLatex(item.location ?? '')}}`
	);

	return `\\section{EDUCATION}\n${entries.join('\n')}`;
}

export function renderResume(data: ResumeData): string {
	const sections = [
		renderHeader(data),
		renderWorkExperience(data.employments),
		renderSkills(data.skills),
		renderActivities(data.activities),
		renderEducation(data.education)
	].filter(Boolean);

	return [
		preamble,
		'',
		String.raw`\begin{document}`,
		'',
		...sections,
		'',
		String.raw`\end{document}`
	]
		.join('\n')
		.concat('\n');
}
