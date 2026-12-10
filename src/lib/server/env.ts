import 'dotenv/config';

import { z } from 'zod';

const booleanString = z
	.enum(['true', 'false', '1', '0'])
	.transform((value) => value === 'true' || value === '1');

const emptyToUndefined = (value: unknown) => (value === '' ? undefined : value);

const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.url().optional());
const optionalEmail = z.preprocess(emptyToUndefined, z.email().optional());

export const envSchema = z
	.object({
		NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

		DATABASE_URL: z.url(),
		REDIS_URL: z.url(),
		REDIS_PREFIX: z.string().min(1).default('trakob:'),

		APP_TIMEZONE: z.string().min(1).default('Asia/Kolkata'),

		PORT: z.coerce.number().int().min(1).max(65535).default(3000),
		HOST: z.string().min(1).default('0.0.0.0'),
		ORIGIN: optionalUrl,

		WORKER_HEALTH_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
		LATEX_SERVICE_URL: z.url().default('http://latex:8080'),
		LOG_LEVEL: z
			.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
			.default('info'),

		BETTER_AUTH_SECRET: optionalString,
		BETTER_AUTH_URL: optionalUrl,
		GITHUB_CLIENT_ID: optionalString,
		GITHUB_CLIENT_SECRET: optionalString,
		OWNER_EMAIL: optionalEmail,

		AI_API_KEY: optionalString,
		AI_MODEL: optionalString,
		EMBEDDING_PROVIDER: z.enum(['openai', 'none']).default('openai'),
		EMBEDDING_API_KEY: optionalString,
		EMBEDDING_MODEL: optionalString,
		EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(1536),

		EMAIL_PROVIDER: z.enum(['imap_smtp', 'gmail']).default('imap_smtp'),
		IMAP_HOST: optionalString,
		IMAP_PORT: z.coerce.number().int().min(1).max(65535).default(993),
		IMAP_USER: optionalString,
		IMAP_PASS: optionalString,
		SMTP_HOST: optionalString,
		SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(465),
		SMTP_SECURE: booleanString.default(true),
		SMTP_USER: optionalString,
		SMTP_PASS: optionalString,
		EMAIL_FROM: optionalEmail,
		SENT_FOLDER: z.string().min(1).default('Sent'),
		DAILY_SEND_CAP: z.coerce.number().int().positive().default(10),

		BACKUP_AGE_PUBLIC_KEY: optionalString,
		BACKUP_RCLONE_REMOTE: optionalString,
		BACKUP_RETENTION_DAYS: z.coerce.number().int().positive().default(14),

		E2E: booleanString.default(false)
	})
	.superRefine((env, ctx) => {
		try {
			new Intl.DateTimeFormat('en-US', { timeZone: env.APP_TIMEZONE });
		} catch {
			ctx.addIssue({
				code: 'custom',
				path: ['APP_TIMEZONE'],
				message: 'Must be a valid IANA timezone, for example Asia/Kolkata'
			});
		}
	});

export type Env = z.infer<typeof envSchema>;

export class EnvValidationError extends Error {
	readonly issues: string[];

	constructor(issues: string[]) {
		super(`Invalid environment configuration:\n- ${issues.join('\n- ')}`);
		this.name = 'EnvValidationError';
		this.issues = issues;
	}
}

let cached: Env | undefined;

export function getEnv(): Env {
	if (cached) return cached;

	const result = envSchema.safeParse(process.env);
	if (!result.success) {
		throw new EnvValidationError(
			result.error.issues.map((issue) => {
				const path = issue.path.length > 0 ? issue.path.join('.') : 'environment';
				return `${path}: ${issue.message}`;
			})
		);
	}

	cached = result.data;
	return cached;
}

export function resetEnvForTests(): void {
	cached = undefined;
}
