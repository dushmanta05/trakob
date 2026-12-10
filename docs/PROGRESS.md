# Progress

Start-here for a new chat: `docs/HANDOVER.md`. Production checklist: `docs/PRODUCTION.md`.

## Status

| Phase                              | Status      | Notes                                                                                     |
| ---------------------------------- | ----------- | ----------------------------------------------------------------------------------------- |
| 0 Foundation                       | Complete    | SvelteKit 3, env/db/redis/health, worker, latex health, Podman images, compose, CI, tests |
| 1 Auth + shell                     | Complete    | Better Auth, GitHub OAuth, owner allowlist, route guard, API token helpers, app shell     |
| 2 Profile / Work Log               | Complete    | Profile, skills, employments, work entries, bullet variants, exact resume seed            |
| 3 LaTeX loop                       | Complete    | Renderer, compile service, editor, preview, versions                                      |
| 4 Job tracker                      | Not started | Kanban, job detail, events, reminders, extension endpoint                                 |
| 5 AI tailoring                     | Not started | JD parse, scoring, selection, rewrite validation, diff                                    |
| 6 Daily suggestions                | Not started | Sources, dedupe, ranking, scheduler, dashboard                                            |
| 7 Contacts / email / cover letters | Not started | CRM, provider, composer, caps, cover letters                                              |
| 8 Email sync / interview prep      | Not started | Mailbox polling, classification, STAR stories                                             |
| 9 Analytics / backups              | Not started | Views, charts, encrypted backup, restore test                                             |

## Phase 0 evidence

- Repo reset: legacy Fastify/Mongoose backend and Astro frontend removed.
- Reference resume kept at `docs/reference/current-resume.pdf`.
- SvelteKit 3.5 + Svelte 5.60 + Vite 8 + TypeScript 6 + Tailwind 4 scaffolded.
- `pnpm check`, `pnpm lint`, `pnpm test:unit`, `pnpm test:integration`, and `pnpm build` pass.
- Postgres and Redis integration tests pass against disposable Podman services.
- Web `/api/health`, worker `/health`, and LaTeX `/health` return 200.
- Web, worker, and LaTeX containers build with Podman.
- `podman-compose -f compose.yaml up -d` brings up `migrate`, `web`, `worker`, and `latex`; web and worker report healthy.
- Offline Tectonic compile succeeds with `--only-cached --untrusted` and one page.
- CI workflow runs install, check, lint, unit, integration, and build.

## Phase 1 evidence

- Better Auth 1.7 with the Drizzle adapter and GitHub provider.
- Auth tables and `api_tokens` migration added.
- Owner allowlist enforced on user creation and on every request.
- `hooks.server.ts` guards pages and APIs: redirects unauthenticated pages, returns 401/403 for APIs.
- Login page, authenticated app shell, sign-out flow, and public health check.
- API tokens are hashed with SHA-256, scoped, revocable, and track last use.
- Test-only email/password auth is gated to `NODE_ENV=test` plus `E2E=true` and never works in production.
- Verified: 39 unit tests, 8 integration tests, and 2 Playwright smoke tests pass; build passes; unauthenticated `/` redirects, `/api/jobs` returns 401, `/api/auth/get-session` returns `null`, and `/login` renders.
- All Phase 1 commits are GPG-signed with a verified key.

## Phase 2 evidence

- Added `profile`, `skills`, `employments`, `work_entries`, `work_entry_skills`, and `bullet_variants`.
- Profile and Work Log pages support create, update, and delete flows with server-side Zod validation.
- Skills support aliases, groups, primary flags, resume visibility, and sort order.
- Work entries support employment links, categories, tech tags, include/pin flags, and bullet variants.
- Seeded 1 profile, 44 skills, 5 employments, 15 work entries, and 34 entry-skill links from `docs/reference/current-resume.pdf`.
- Seed is idempotent and does not overwrite user edits.
- Verified: 53 unit tests, 23 integration tests, and 2 Playwright tests pass; `pnpm check`, `pnpm lint`, and `pnpm build` pass.
- Authenticated SSR verified for `/profile` and `/work-log` with seeded content.
- All Phase 2 commits are GPG-signed.

## Phase 3 evidence

- Added `resume_templates` and `resume_versions` with migration `0003`.
- Added a LaTeX escaper with tests for every special character, typography, newlines, Unicode, URLs, and injection attempts.
- Added the structured resume schema and a Jake-style A4 renderer with snapshots.
- Added a resume builder from profile, employments, work entries, and skills.
- Implemented `POST /compile` in the LaTeX service with `--untrusted --only-cached`, a 30s timeout, line-level error parsing, and `pdfinfo` page counts.
- Added the web compile client with SHA-256 Redis caching, Zod response validation, and one-page enforcement.
- Added `/resume` with a CodeMirror editor, PDF.js preview, debounced compile, inline errors, download, and version history.
- Verified the seeded resume compiles offline in the container to one A4 page.
- Verified authenticated compile, save, reload, and delete against the test database.
- Verified: 89 unit tests, 30 integration tests, and 2 Playwright tests pass; `pnpm check`, `pnpm lint`, and `pnpm build` pass.
- All Phase 3 commits are GPG-signed.

## Next

- Phase 4: job tracker tables, kanban, job detail, events, reminders, extension endpoint.
- Manual setup needed: GitHub OAuth app with `user:email`, production `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `OWNER_EMAIL`, VPS Postgres/Redis roles.
