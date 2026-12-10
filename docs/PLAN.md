# Trakob: Job Tracker + AI Resume Tailor (Personal, Self-Hosted)

Project name: **Trakob** (track + job). Single-user app on a private VPS. It tracks jobs, tailors a LaTeX resume from a **Work Log** using AI, suggests jobs daily, writes cold emails and cover letters, prepares interview material, and keeps a small contacts CRM.

`AGENTS.md` is the authoritative workflow for coding agents. `docs/PROGRESS.md` records the current phase. `docs/HANDOVER.md` is the start-here file for a new chat. `docs/PRODUCTION.md` is the production checklist.

---

## 1. Decisions

| Question          | Decision                                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Separate backend? | **No separate Express/Nest/FastAPI.** SvelteKit server code (`+server.ts`, `+page.server.ts`, form actions) is the backend/API.                        |
| What else runs?   | A **BullMQ worker** (same repo) for cron and long jobs, and a **LaTeX compile service** (Tectonic, Podman).                                            |
| Language          | TypeScript everywhere.                                                                                                                                 |
| Frontend          | SvelteKit 3 with Svelte 5 runes, Tailwind 4, shadcn-svelte.                                                                                            |
| Runtime           | Node 24 LTS in containers. Minimum supported: Node 22.17.                                                                                              |
| Package manager   | pnpm 10.                                                                                                                                               |
| Auth              | Better Auth + GitHub OAuth, locked to `OWNER_EMAIL`.                                                                                                   |
| Database          | Existing Postgres on the VPS, dedicated database and role.                                                                                             |
| Embeddings        | OpenAI `text-embedding-3-small` (1536-d), stored as `double precision[]`, cosine similarity in app code. pgvector is optional and not required for v1. |
| Queue/cache       | Existing Redis, BullMQ, `trakob:` key prefix.                                                                                                          |
| Deploy            | Podman Compose on the VPS.                                                                                                                             |
| Resume output     | LaTeX compiled to PDF, matching the current one-page resume.                                                                                           |
| Repo reset        | The legacy Fastify/Mongoose + Astro code was deleted. There is no data migration. The current resume is kept at `docs/reference/current-resume.pdf`.   |

## 2. Stack

| Layer       | Choice                                                                                                                      |
| ----------- | --------------------------------------------------------------------------------------------------------------------------- |
| UI          | SvelteKit 3.5, Svelte 5.60, TypeScript 6, Tailwind 4, shadcn-svelte                                                         |
| Editor      | CodeMirror 6. LaTeX mode: `@codemirror/legacy-modes/mode/stex` with `StreamLanguage`. Diff view: `@codemirror/merge`.       |
| PDF preview | `pdfjs-dist` in the browser                                                                                                 |
| API         | SvelteKit server routes, `@sveltejs/adapter-node` 6                                                                         |
| Validation  | Zod 4 for forms, API inputs, env, and AI outputs                                                                            |
| ORM / DB    | Drizzle ORM 0.45 + `postgres` (postgres.js) + drizzle-kit 0.31                                                              |
| Auth        | Better Auth 1.7 + `@better-auth/drizzle-adapter`                                                                            |
| Queue       | BullMQ 6, Job Schedulers (`upsertJobScheduler`)                                                                             |
| LaTeX       | Tectonic 0.17 in a sandboxed container                                                                                      |
| AI          | Vercel AI SDK (`ai` + `@ai-sdk/anthropic`) behind one provider wrapper; structured outputs; embeddings via `@ai-sdk/openai` |
| Email       | IMAP/SMTP via `imapflow`, `nodemailer`, `mailparser`; Gmail API optional behind `EmailProvider`                             |
| Charts      | shadcn-svelte chart components (LayerChart)                                                                                 |
| Tests       | Vitest 5, Testing Library for Svelte, Playwright                                                                            |
| Proxy/TLS   | Existing reverse proxy, or Caddy                                                                                            |
| Backups     | `pg_dump` + `age` + `rclone`                                                                                                |

SvelteKit 3 notes:

- `$lib` is replaced by `#lib`. Imports use explicit extensions, for example `#lib/server/db/client.js`.
- Configuration lives in `vite.config.ts`; there is no `svelte.config.js`.
- `$app/environment` is now `$app/env`. `$env/*` is deprecated; shared server code reads `process.env` through the validated env module.
- `json()` and `text()` helpers are deprecated; use `Response.json()` and `new Response()`.

## 3. Architecture

```text
Browser (SvelteKit UI)
   │  session cookie from Better Auth
SvelteKit server (API, auth guard, form actions) ──► Postgres
   │                                                  ▲
   ├──► Redis (BullMQ queues, caches)                 │
   ├──► latex service (Tectonic, internal network)    │
   ├──► AI provider API                               │
   └──────── enqueue ──► Worker (BullMQ) ─────────────┘
          daily job fetch, ranking, email sync, reminders,
          scheduled sends, nightly backup, cleanup
```

Repo layout:

```text
/src
  /routes
    /login
    /(app)/dashboard
    /(app)/jobs            kanban + /[id]
    /(app)/work-log
    /(app)/profile
    /(app)/resume
    /(app)/cover-letters
    /(app)/emails
    /(app)/contacts
    /(app)/interview-prep
    /(app)/analytics
    /(app)/settings
    /api                   compile, ai, webhooks, extension endpoint, health
  /lib
    /server
      db/ (schema, client, migrations, queries)
      auth/ ai/ latex/ email/ job-sources/ queue/ backup/
      env.ts health.ts redis.ts
    /schemas               shared Zod schemas
    /components
/worker                    BullMQ entry + health server
/services/latex            Containerfile + HTTP wrapper
/drizzle                   committed migrations
/scripts                   migrate, backup, restore, test helpers
/tests
  /unit
  /integration
  /e2e
  /fixtures
/docs/reference            current resume PDF
/compose.yaml
/compose.test.yaml
/.github/workflows/ci.yml
/AGENTS.md
/README.md
/docs/PLAN.md
/docs/PROGRESS.md
/docs/HANDOVER.md
/docs/PRODUCTION.md
```

Shared server modules must not import `$app/*`; the worker and scripts reuse them.

## 4. Auth

- Better Auth with the Drizzle adapter. Auth tables live in the same Postgres database.
- GitHub OAuth only. The GitHub app must request `user:email`.
- `OWNER_EMAIL` is the only email allowed. Enforce with `databaseHooks.user.create.before` and deny sessions whose user email does not match.
- `hooks.server.ts` guards every route except `/login`, `/api/auth/*`, `/api/health`, static assets, and the token-authenticated extension endpoint.
- API routes return 401 JSON; pages redirect to `/login`.
- Machine endpoints use a personal API token. Store only a SHA-256 hash and a short prefix; scope tokens to the minimum endpoints.
- Extension/bookmarklet requests use `Authorization: Bearer <token>`, JSON bodies, and explicit CORS for the extension origin. Never put tokens in query strings.
- Keep GitHub login separate from the Gmail connection.
- Optional second layer: Tailscale or Cloudflare Access.

## 5. Resume Format

The template reproduces the current single-column resume, in this order:

1. **Header:** name, phone, email, GitHub, LinkedIn, portfolio, with Font Awesome icons.
2. **Work Experience:** company and date range, then roles with dates, then bullets.
3. **Technical Skills:** grouped lines: Languages; Frameworks & Libraries; Databases; Tools & Platforms.
4. **Other Activities:** open-source contributions, technical blogging, with links.
5. **Education:** VSSUT, Burla, B.Tech Electrical Engineering, 2015–2019.

Rules:

- One page. Tailoring may reorder skills and choose/reword bullets, but must preserve section order.
- The template is Jake's-style (`\resumeSubheading`, `\resumeItem`) rendered from structured data. The AI never writes full LaTeX unless the owner requests a raw edit.
- Escape all user text before insertion: `& % $ # _ { } ~ ^ \`.
- Compile with Tectonic, read the page count from `pdfinfo`, and reject anything over one page.
- Cover letters use a second template (`resume_templates.kind = 'cover_letter'`) with the same visual language.

## 6. Profile and Work Log

### Profile

Name, phone, email, links, location, education (JSONB), other activities (JSONB), and skill groups.

### Skills

`name`, `group_name`, `aliases[]`, `is_primary`, `include_in_resume`, `sort_order`. Aliases are used for JD matching (`k8s` = Kubernetes). Every Work Log entry picks skills from this table, with inline "add new skill".

Skills used in work but not printed in the resume can still be tagged; `include_in_resume = false` keeps them out of the skills line.

### Employments

Company, title, start/end, location, sort order. Each role is a row so multiple roles can sit under one company.

### Work Log entries

| Field                  | Example                                                      |
| ---------------------- | ------------------------------------------------------------ |
| Employment             | HyScaler, SDE-1                                              |
| Title                  | Redis aggregated cache layer                                 |
| What I did             | Used HSET/ZSET structures instead of plain key-value caching |
| Impact                 | Cache lookup time down 40%                                   |
| Tech used              | Redis, Python, FastAPI                                       |
| Category tags          | backend, performance, caching                                |
| Include in resume pool | yes/no                                                       |
| Pinned                 | always include (optional)                                    |
| Original bullet        | current resume wording, kept as baseline                     |
| Sort order             | deterministic ordering                                       |

Entries may have multiple **bullet variants** (short, long, backend-focused, AI-focused). The AI input-assist button turns rough notes into a draft entry; it is not saved until the owner saves it.

## 7. AI Tailoring Pipeline

1. **Parse the JD** into structured JSON: required skills, nice-to-haves, seniority, domain, keywords, responsibilities.
2. **Score entries** by skill overlap (including aliases), category match, and embedding similarity. If no embedding key is configured, use lexical/alias scoring.
3. **Select entries** to fit one page. Respect pinned entries and per-role bullet limits.
4. **Rewrite** each selected entry into a bullet using only its stored facts. Output validated JSON: `{ entryId, bullet, techUsed[] }`.
5. **Validate in code (not AI):**
   - every number or percentage in a bullet must appear in the source entry (normalize ranges and en/em dashes);
   - every known skill mentioned in a bullet must be in that entry's skills;
   - every bullet has a valid, unique `entryId`;
   - the entry belongs to the resume pool;
   - pinned entries are included;
   - per-role limits are respected.
6. **Reorder skills** by JD relevance, only using skills the owner has.
7. **Render** LaTeX, compile, and return the PDF plus match score, matched keywords, gaps, page count, and a change summary.
8. The owner accepts or rejects each bullet in a diff view and may edit freely.
9. Save as a resume version linked to the job.

Chat editing ("make it more backend-focused", "fit on one page") operates on structured data first and returns a diff. Raw LaTeX edits are allowed in the editor.

Guardrails in the system prompt: never invent employers, titles, dates, skills, or metrics. Gaps are reported, not filled.

## 8. Modules

### Dashboard

Today's suggested jobs (top 5–10 with "why it fits" and apply/skip), follow-ups due, pipeline counts, weekly stats.

### Job tracker

- Kanban: Saved, Applied, Screening, Interview, Offer, Rejected.
- Fields: company, role, URL, JD text, location, salary, source, notes, contacts, resume version used, cover letter, dates.
- Timeline per job (`job_events`).
- Add by pasting a JD, or via bookmarklet/extension using a personal token.
- Follow-up reminders default to 7 days after applying with no reply.

### Resume studio

Split view: CodeMirror left, PDF right, chat panel, and **Tailor from JD**. Version history and compare. Debounced compile (~1 second), inline errors.

### Daily job suggestions

- Worker runs daily via BullMQ Job Scheduler.
- Legal sources: Adzuna (India), Remotive, RemoteOK, Himalayas, and public Greenhouse/Lever/Ashby boards for a company list in settings.
- Pipeline: fetch, normalize, dedupe, embedding similarity vs Work Log/profile, LLM re-rank the top ~30 with a reason, store, show on dashboard.
- Preferences: roles, locations, remote, salary floor, excluded companies/keywords.
- **Do not scrape LinkedIn or Naukri.**

### Cold email

- Inputs: company, role, recipient, angle.
- AI drafts using relevant Work Log entries; owner edits; optionally attach a resume PDF.
- Templates: referral ask, recruiter intro, follow-up.
- Send through `EmailProvider`, log against job/contact, schedule follow-ups.
- **Always human review before sending.** Enforce daily send cap and per-domain throttle in server code.

### Cover letters

Same JD + Work Log selection as tailoring. Output editable text and a PDF using the cover-letter template. Saved and linked to the job.

### Interview prep

Generated when a job moves to Screening/Interview or on demand: technical and behavioral questions, gaps to brush up on, and STAR stories built from Work Log entries. Each story cites its source entry.

### Contacts / referrals

Name, company, role, email, LinkedIn URL, relationship, notes, linked jobs and emails, last contacted, follow-up date.

### Email-to-status sync

Worker polls the mailbox, classifies application-related emails, and **proposes** a status change. Auto-apply only for high-confidence cases when enabled. Match by company domain, thread IDs, and sent-email history.

### Analytics

Response and interview rates by resume version, source, and week; time-to-response; funnel counts. SQL views over the job tables, charted with shadcn-svelte charts.

### Backups

Nightly `pg_dump`, `age` encryption, `rclone` upload, retention, and alert on failure. A documented restore procedure is tested once.

### Data retention

Postgres is the only database. A weekly worker cleanup job applies configurable policies.

| Table                                                 | Policy                                                                         |
| ----------------------------------------------------- | ------------------------------------------------------------------------------ |
| `suggested_jobs`                                      | Delete skipped/ignored rows after 30–60 days. Never delete saved/applied jobs. |
| `ai_runs`                                             | Keep 90 days.                                                                  |
| `chat_messages`                                       | Keep with their resume version; prune orphans.                                 |
| `emails` received                                     | Store only emails linked to a job or contact, plus classification.             |
| `jobs`, `resume_versions`, `work_entries`, `contacts` | Never auto-delete.                                                             |

Indexes: unique `suggested_jobs(source, external_id)`, indexes on `jobs(status)`, `jobs(applied_at)`, `ai_runs(created_at)`, `chat_messages(scope, scope_id)`, and unique `emails(provider, provider_message_id)`.

## 9. Email Integration

- **Default: IMAP/SMTP with an app password.** Simplest for one personal mailbox; no Google OAuth verification problem.
- **Optional: Gmail API.** Better labels/threading, but sensitive scopes and testing-mode token expiry. Keep it behind `EmailProvider`.
- Set SPF/DKIM/DMARC if sending from a custom domain.
- Save sent mail to the configured Sent folder.
- `email_sync_state` stores folder UID validity and last UID.
- Status-sync classification is proposal-only unless the owner enables auto-apply.

## 10. Data Model

Better Auth owns `user`, `session`, `account`, and `verification`; generate those with its CLI. App tables use UUID primary keys unless noted.

```sql
-- Better Auth: user, session, account, verification (generated)

profile (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text, email text, github_url text, linkedin_url text,
  portfolio_url text, location text,
  education jsonb not null default '[]',
  other_activities jsonb not null default '[]',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

skills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  group_name text not null,
  aliases text[] not null default '{}',
  is_primary boolean not null default false,
  include_in_resume boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index skills_name_lower_idx on skills (lower(name));

employments (
  id uuid primary key default gen_random_uuid(),
  company text not null, title text not null,
  start_date date not null, end_date date,
  location text, sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

work_entries (
  id uuid primary key default gen_random_uuid(),
  employment_id uuid not null references employments(id) on delete cascade,
  title text not null, description text not null, impact text,
  original_bullet text,
  categories text[] not null default '{}',
  include_in_resume boolean not null default true,
  pinned boolean not null default false,
  sort_order integer not null default 0,
  embedding double precision[],
  embedding_model text,
  embedded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

work_entry_skills (
  work_entry_id uuid references work_entries(id) on delete cascade,
  skill_id uuid references skills(id) on delete cascade,
  primary key (work_entry_id, skill_id)
);

bullet_variants (
  id uuid primary key default gen_random_uuid(),
  work_entry_id uuid not null references work_entries(id) on delete cascade,
  label text not null, text text not null,
  approved boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

resume_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null, kind text not null default 'resume',
  latex_source text not null, is_default boolean not null default false,
  created_at timestamptz not null default now()
);

resume_versions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  template_id uuid references resume_templates(id),
  data jsonb not null, latex_source text not null,
  job_id uuid references jobs(id) on delete set null,
  based_on_version_id uuid references resume_versions(id) on delete set null,
  change_summary jsonb, match_score integer,
  matched_keywords text[] not null default '{}',
  gaps text[] not null default '{}',
  page_count integer,
  created_at timestamptz not null default now()
);

jobs (
  id uuid primary key default gen_random_uuid(),
  company text not null, title text not null,
  url text, location text, salary text, jd_text text, jd_parsed jsonb,
  source text, status text not null default 'saved',
  applied_at timestamptz, resume_version_id uuid references resume_versions(id) on delete set null,
  follow_up_on date, last_activity_at timestamptz,
  status_changed_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

job_events (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  type text not null, note text, metadata jsonb,
  at timestamptz not null default now()
);

contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null, email text, company text, role text,
  linkedin_url text, relationship text, notes text,
  last_contacted_at timestamptz, follow_up_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

job_contacts (
  job_id uuid references jobs(id) on delete cascade,
  contact_id uuid references contacts(id) on delete cascade,
  primary key (job_id, contact_id)
);

emails (
  id uuid primary key default gen_random_uuid(),
  job_id uuid references jobs(id) on delete set null,
  contact_id uuid references contacts(id) on delete set null,
  direction text not null, status text not null,
  provider text, provider_message_id text, provider_thread_id text,
  from_address text, to_address text, subject text,
  body_text text, body_html text,
  classification text, classification_confidence numeric,
  approved_at timestamptz, scheduled_at timestamptz,
  sent_at timestamptz, received_at timestamptz, error text,
  created_at timestamptz not null default now()
);
create unique index emails_provider_message_idx on emails (provider, provider_message_id);

status_suggestions (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  email_id uuid not null references emails(id) on delete cascade,
  proposed_status text not null, confidence numeric not null,
  reason text, status text not null default 'pending',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

cover_letters (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  content text not null, latex_source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

interview_preps (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  questions jsonb not null default '[]',
  star_stories jsonb not null default '[]',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

suggested_jobs (
  id uuid primary key default gen_random_uuid(),
  source text not null, external_id text not null,
  data jsonb not null, score numeric, reason text,
  recommendation text, shown_on date,
  action text not null default 'shown',
  job_id uuid references jobs(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (source, external_id)
);

job_preferences (
  id integer primary key default 1,
  roles text[] not null default '{}',
  locations text[] not null default '{}',
  remote boolean not null default true,
  salary_floor integer,
  excluded text[] not null default '{}',
  watch_companies jsonb not null default '[]',
  updated_at timestamptz not null default now()
);

app_settings (
  key text primary key,
  value jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

email_sync_state (
  id uuid primary key default gen_random_uuid(),
  folder text not null unique,
  uid_validity bigint, last_uid bigint,
  updated_at timestamptz not null default now()
);

chat_messages (
  id uuid primary key default gen_random_uuid(),
  scope text not null, scope_id uuid not null,
  role text not null, content text not null,
  created_at timestamptz not null default now()
);
create index chat_messages_scope_idx on chat_messages (scope, scope_id, created_at);

ai_runs (
  id uuid primary key default gen_random_uuid(),
  kind text not null, model text,
  input_tokens integer, output_tokens integer,
  duration_ms integer, ok boolean not null,
  error text, metadata jsonb,
  created_at timestamptz not null default now()
);
create index ai_runs_created_at_idx on ai_runs (created_at);

api_tokens (
  id uuid primary key default gen_random_uuid(),
  name text not null, token_hash text not null unique, prefix text not null,
  scopes text[] not null default '{}',
  last_used_at timestamptz, revoked_at timestamptz,
  created_at timestamptz not null default now()
);

backup_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null, finished_at timestamptz,
  ok boolean, size_bytes bigint, location text, error text
);
```

`resume_versions.data` shape:

```json
{
	"profile": {},
	"employments": [
		{
			"employmentId": "uuid",
			"company": "HyScaler",
			"title": "SDE-1",
			"startDate": "2025-08-01",
			"endDate": null,
			"bullets": [{ "entryId": "uuid", "text": "...", "techUsed": ["Redis"] }]
		}
	],
	"skills": [{ "group": "Databases", "skills": ["PostgreSQL"] }],
	"activities": [],
	"education": [],
	"validation": { "ok": true, "issues": [] }
}
```

Analytics are SQL views over `jobs`, `job_events`, and `resume_versions`.

## 11. LaTeX Service and Safety

- Container with Tectonic 0.17 and a tiny Node HTTP wrapper.
- `GET /health`, `POST /compile` (source in, PDF or structured error out).
- Run `tectonic --untrusted --only-cached`, with `TECTONIC_UNTRUSTED_MODE=1`.
- Pre-warm the Tectonic cache during image build by compiling `services/latex/prewarm.tex`. Remove the prewarm source/output afterward.
- Runtime: read-only root filesystem, `/tmp` tmpfs, non-root UID 10001, `cap_drop: ALL`, `no-new-privileges`, PID/memory/CPU limits, internal Podman network with no egress.
- Return `{ pageCount, errors: [{ line, message }] }`. Parse Tectonic logs for line-level errors.
- Cache compiled PDFs in Redis by SHA-256 source hash with a TTL.
- The LaTeX service is never published on a public port.

## 12. Deployment

Compose services: `migrate`, `web`, `worker`, `latex` (and the existing reverse proxy or Caddy). Use `podman-compose`, not the `podman compose` wrapper on hosts where its Docker Compose provider sets `oom_score_adj` and breaks health checks.

- Node 24 images.
- `web` exposes `${PORT:-3000}` only.
- `worker` serves health on `3001`.
- `latex` is on an `internal: true` network only.
- `web` and `worker` join both the default network and the internal network.
- Reach host Postgres/Redis via `host.containers.internal`, which Podman resolves automatically.
- Create a dedicated database and role `trakob_app`; use a Redis ACL user and password; keep the `trakob:` prefix.
- Check pgvector availability only if it is later adopted; v1 stores embeddings in `double precision[]`.
- Firewall to 80/443/SSH only; automatic security updates.
- Secrets live in `.env` and never in git: DB URL, Redis URL, `BETTER_AUTH_SECRET`, GitHub OAuth keys, `OWNER_EMAIL`, AI keys, email credentials, backup keys, rclone config.
- Health endpoints: `/api/health` (web), `:3001/health` (worker), `:8080/health` (latex).
- `migrate` runs before `web` and `worker` start.

## 13. Build Phases and Acceptance Criteria

Work one phase at a time. Each phase is test-first; do not mark it done until its tests and the full gate pass.

**Phase 0: Foundation.** Repo reset, SvelteKit 3, Tailwind 4, shadcn-svelte, Drizzle, migrations, Compose, env validation, health endpoints, worker and LaTeX health stubs, CI.

Done when:

- `pnpm check`, `pnpm lint`, `pnpm test:all`, and `pnpm build` pass.
- `/api/health`, worker `/health`, and latex `/health` are green against disposable Postgres/Redis.
- Migrations apply cleanly to an empty database.
- shadcn-svelte works under SvelteKit 3 (or a compatible `$lib` alias is added).
- No secrets are tracked.

**Phase 1: Auth + shell.** Better Auth + GitHub login, owner allowlist, route guard, app layout.

Done when:

- Only `OWNER_EMAIL` can reach any page.
- Other emails are rejected.
- Unauthenticated API calls return 401.
- Test auth is disabled in production.

**Phase 2: Profile, Skills, Employments, Work Log.** CRUD, tech multi-select, categories, include/pin flags, seed from Appendix A.

Done when:

- Every current resume bullet exists as a Work Log entry with tech tags.
- The seed matches `docs/reference/current-resume.pdf`.
- Alias resolution and unique constraints are tested.

**Phase 3: LaTeX compile loop.** Template, structured-data renderer, escaper, compile service, editor + PDF preview, versions.

Done when:

- The generated PDF matches the current one-page layout.
- A compile works offline with the pre-warmed cache.
- Escaper and page-count tests pass.

**Phase 4: Job tracker.** Kanban, job detail, events, reminders, paste-JD add, extension token endpoint.

Done when:

- A job moves from Saved to Offer with a linked resume version.
- Token auth, CORS, and 401 behavior are tested.

**Phase 5: AI tailoring + chat.** JD parse, scoring, selection, rewrite, code-level validation, diff accept/reject, match score and gaps, chat edits.

Done when:

- A pasted JD yields a one-page tailored resume where every bullet validates against a Work Log entry.
- Adversarial validators reject invented numbers, unlisted tech, and bad entry IDs.

**Phase 6: Daily suggestions.** Sources, dedupe, ranking, dashboard, preferences.

Done when:

- The daily scheduler runs on time and shows ranked suggestions with reasons.
- Source adapters use fixtures and dedupe correctly.
- No prohibited scraping is used.

**Phase 7: Contacts + cold email + cover letters.** CRM, `EmailProvider`, composer, review step, caps, follow-up scheduling, cover-letter generation.

Done when:

- The owner can email a contact with an attached tailored PDF and see it logged.
- No email sends without approval.
- Cover-letter citations validate against Work Log entries.

**Phase 8: Email sync + interview prep.** Mailbox polling, classification, review badges, interview generator with STAR stories.

Done when:

- A test rejection/interview email produces a proposed status change.
- Auto-apply stays off unless enabled for high confidence.
- STAR stories cite valid entries.

**Phase 9: Analytics + backups.** Views and charts, nightly encrypted backup, restore doc.

Done when:

- A backup restores cleanly into a scratch database.
- Analytics views match seeded expectations.

## 14. Agent Instructions

`AGENTS.md` is the authoritative workflow. Key rules:

- Work one phase at a time and write tests first.
- Commit after every distinct verified sub-task.
- Use Conventional Commits with a lowercase subject and no body or attribution.
- Zero comments in code unless one carries non-obvious information. Never restate the next line.
- TypeScript strict mode, Svelte 5 runes, SvelteKit 3 conventions, `#lib` imports.
- Validate all external input and AI output with Zod; reject failures visibly.
- Use Drizzle migrations; no ad-hoc SQL.
- Keep secrets out of code, logs, and git.
- Use Better Auth; do not write custom auth primitives.
- Escape all LaTeX; never let AI invent facts.
- Run `pnpm check`, `pnpm lint`, `pnpm test:all`, and `pnpm build` before declaring a phase done.

## 15. Testing and TDD

### Test layers

| Layer       | Location                         | Command                 |
| ----------- | -------------------------------- | ----------------------- |
| Unit        | `src/**/*.test.ts`, `tests/unit` | `pnpm test:unit`        |
| Integration | `tests/integration`              | `pnpm test:integration` |
| End-to-end  | `tests/e2e`                      | `pnpm test:e2e`         |
| Coverage    | server logic and validators      | `pnpm test:coverage`    |

### Environment

- Integration tests use a real disposable Postgres and Redis.
- Defaults come from `.env.test`:
  - Postgres: `127.0.0.1:55432`, database `trakob_test`, user/password `trakob`/`trakob`
  - Redis: `127.0.0.1:56379`
- Start services with `podman-compose -f compose.test.yaml up -d` or the direct `podman run` commands in `README.md`.
- Integration tests run serially and truncate tables between tests.
- Unit tests never require a live AI key. Mock the provider wrapper.

### Test-first requirements by phase

| Phase | Write first                                                                                              |
| ----- | -------------------------------------------------------------------------------------------------------- |
| 0     | Env validation, migration smoke, health unit/integration, worker/latex health, route status codes        |
| 1     | Owner allowlist, route guard 401/redirect, API token hash/scope, test auth disabled in production        |
| 2     | CRUD validation, alias resolution, exact seed bullets, unique constraints, include/pin filters           |
| 3     | Escaper adversarial cases, renderer snapshot, compile timeout/error parsing, offline compile, page count |
| 4     | Status transitions, kanban queries, job events, follow-up queries, extension token + CORS                |
| 5     | JD schema, deterministic scoring, selection rules, rewrite validators, match/gaps, diff accept/reject    |
| 6     | Source adapters, normalize/dedupe, ranking, scheduler idempotency, retention                             |
| 7     | Fake `EmailProvider`, send cap/throttle, approval required, cover-letter citations, attachment           |
| 8     | Classifier fixtures, proposal-only behavior, auto-apply threshold, STAR citations                        |
| 9     | SQL views, funnel stats, encrypted backup, restore into scratch DB, cleanup                              |

### Rules

- Write the failing assertion first; watch it fail for the right reason; then implement.
- Use fixtures for job sources, email classifiers, LaTeX logs, and AI outputs.
- No phase is done with failing tests or skipped integration coverage for newly added server logic.
- Target 90% coverage for pure server logic; 100% branch coverage for the LaTeX escaper, tailoring validators, and classifier parsing.
- CI runs install, check, lint, unit, integration, and build.

## Appendix A: Seed Data from the Current Resume

### Profile

- Dushmanta Behera
- (+91) 9556515251
- dushmanta0511@gmail.com
- GitHub: `https://github.com/dushmanta05` (confirm)
- LinkedIn: `https://www.linkedin.com/in/dushmanta-behera` (confirm)
- Portfolio: `https://dushmanta.dev`
- Education: VSSUT, Burla, B.Tech Electrical Engineering, 2015–2019, Burla, Odisha.
- Other activities:
  - Open Source Contributions: Contributed to repositories like Brave, LangChain, Stanford NLP, etc. — `dushmanta.dev/oss-contributions`
  - Technical Blogging: Write about things I learn and build to help others — `dushmanta.dev/blog`

### Skills

Printed groups (`include_in_resume = true`, `is_primary = true`):

- **Languages:** Python, JavaScript, TypeScript, HTML/CSS, PHP, Markdown
- **Frameworks & Libraries:** FastAPI, Node.js, NestJS, React, Next.js, Tailwind, Laravel, GraphQL, Astro
- **Databases:** PostgreSQL, MongoDB, pgvector, MySQL
- **Tools & Platforms:** Claude Code, Antigravity CLI, OpenCode, Git, GitHub, GitHub Actions, Docker, GitLab, VPS, Nginx, Caddy, Celery

Tag-only skills (`include_in_resume = false`):

- Redis, SAML, Gemini, Amazon Bedrock, OpenRouter, WordPress, WooCommerce, Shopify, Docling, Kreuzberg, Unstructured, Hugging Face, Flower

### Employments

| Company     | Title                         | Dates                |
| ----------- | ----------------------------- | -------------------- |
| HyScaler    | SDE-1                         | Aug 2025 – Present   |
| HyScaler    | Junior Software Developer     | Aug 2024 – July 2025 |
| HyScaler    | Software Developer Apprentice | Jan 2024 – July 2024 |
| Infophy     | Frontend Developer Intern     | Sept 2023 – Jan 2024 |
| Invicta Ltd | Frontend Developer            | Dec 2023 – Mar 2024  |

### Work Log Entries

Use these exact baseline bullets as `original_bullet`.

**HyScaler, SDE-1**

1. Developed a RAG microservice using Postgres + pgvector, achieving 75–80% improvement in context-aware responses. — Tech: Python, PostgreSQL, pgvector. Tags: ai, rag, backend.
2. Implemented document extraction pipeline using Docling, Kreuzberg, and Unstructured with Hugging Face embeddings, achieving 90% similarity in semantic search. — Tech: Python, Docling, Kreuzberg, Unstructured, Hugging Face. Tags: ai, data-pipeline.
3. Configured Celery with Redis for offloading document processing, enabling parallel extraction and optimized resource usage; integrated Flower for task monitoring. — Tech: Celery, Redis, Python, Flower. Tags: backend, async, infra.
4. Built and deployed FastAPI backend microservices exposing RESTful APIs for the document text-extraction pipeline, cutting manual review time by 50%. — Tech: FastAPI, Python. Tags: backend, api.
5. Designed an aggregated cache layer using Redis HSET/ZSET data structures in place of standard key-value caching, cutting cache lookup time by 40%. — Tech: Redis. Tags: backend, performance, caching.
6. Implemented SAML-based Single Sign-On (SSO) to authenticate users into a partner health-service platform via IdP-issued assertions, removing the need for separate credential entry. — Tech: SAML. Tags: security, auth, integration.

**HyScaler, Junior Software Developer**

7. Improved query performance using MongoDB aggregation pipelines on a large prescription dataset, implementing pagination to eliminate load timeouts. — Tech: MongoDB, Node.js. Tags: backend, performance, database.
8. Automated monthly emails and membership workflows via cron jobs, using Node.js worker threads to parse and process large-scale CSV data, removing manual processes and achieving 100% uptime. — Tech: Node.js. Tags: backend, automation.
9. Integrated Gemini, Amazon Bedrock, and OpenRouter with structured data output for downstream processing. — Tech: Gemini, Amazon Bedrock, OpenRouter. Tags: ai, integration.
10. Built and deployed a microservice to list application on ADP Marketplace, enabling employer lifecycle management, bringing 25 new employers. — Tech: Node.js. Tags: backend, integration.
11. Set up a lightweight CI/CD pipeline using GitHub webhooks to automatically deploy projects to a VPS on every push, eliminating manual deployment steps. — Tech: Git, GitHub, VPS. Tags: devops, automation.

**HyScaler, Software Developer Apprentice**

12. Implemented Spatie Role-Permission package and configured Laravel jobs/queues for scalable role management and background API processing in CRM. — Tech: Laravel, PHP. Tags: backend, auth.
13. Integrated GraphQL endpoints for flexible querying and improved client-server communication. — Tech: GraphQL. Tags: backend, api.

**Infophy, Frontend Developer Intern**

14. Designed responsive landing and product pages for a multi-vendor WordPress + WooCommerce e-commerce platform, improving product display and search speed. — Tech: WordPress, WooCommerce, HTML/CSS. Tags: frontend, ecommerce.

**Invicta Ltd, Frontend Developer**

15. Integrated Shopify GraphQL APIs for product data and checkout functions. — Tech: GraphQL, Shopify. Tags: frontend, ecommerce, integration.

## Appendix B: Environment Variables

```dotenv
NODE_ENV=development
PORT=3000
HOST=0.0.0.0
ORIGIN=https://jobs.example.com
APP_TIMEZONE=Asia/Kolkata
LOG_LEVEL=info

DATABASE_URL=postgres://trakob_app:***@host.containers.internal:5432/trakob
REDIS_URL=redis://default:***@host.containers.internal:6379/1
REDIS_PREFIX=trakob:

WORKER_HEALTH_PORT=3001
LATEX_PORT=8080
LATEX_SERVICE_URL=http://latex:8080

BETTER_AUTH_SECRET=
BETTER_AUTH_URL=https://jobs.example.com
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
OWNER_EMAIL=dushmanta0511@gmail.com

AI_API_KEY=
AI_MODEL=
EMBEDDING_PROVIDER=openai
EMBEDDING_API_KEY=
EMBEDDING_MODEL=text-embedding-3-small
EMBEDDING_DIMENSIONS=1536

ADZUNA_APP_ID=
ADZUNA_APP_KEY=

EMAIL_PROVIDER=imap_smtp
IMAP_HOST=
IMAP_PORT=993
IMAP_USER=
IMAP_PASS=
SMTP_HOST=
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=
SENT_FOLDER=Sent
DAILY_SEND_CAP=10

BACKUP_AGE_PUBLIC_KEY=
BACKUP_RCLONE_REMOTE=
BACKUP_RETENTION_DAYS=14

E2E=false
```
