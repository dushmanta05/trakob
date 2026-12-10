# Handover

Start-here file for a fresh chat. Read `AGENTS.md` and `docs/PLAN.md`, then this file. Work one phase at a time, tests first, and commit frequently with GPG signatures.

**Current state: Phases 0–3 are complete. Phase 4 is next.**

## Repo and stack

- Path: `/home/dushmanta/Desktop/development/projects/trakob`
- SvelteKit 3.5, Svelte 5.60, TypeScript 6, Vite 8, Tailwind 4, adapter-node.
- Node 24 locally and in containers. Minimum supported by SvelteKit 3: 22.17.
- Postgres 17 + Drizzle 0.45, Redis 7 + BullMQ 6.
- Better Auth 1.7 + GitHub OAuth, owner allowlist.
- Zod 4 validation, Vitest 5, Playwright.
- Podman + `podman-compose` for local and server containers.
- Import alias: `#lib`, not `$lib`. Config lives in `vite.config.ts`, not `svelte.config.js`.
- Commits are GPG-signed with key `106F28C9FCDB1AF7`. Use `git commit -S`.

## Phase status

| Phase                              | Status   |
| ---------------------------------- | -------- |
| 0 Foundation                       | Complete |
| 1 Auth + shell                     | Complete |
| 2 Profile / Work Log               | Complete |
| 3 LaTeX loop                       | Complete |
| 4 Job tracker                      | **Next** |
| 5 AI tailoring                     | Pending  |
| 6 Daily suggestions                | Pending  |
| 7 Contacts / email / cover letters | Pending  |
| 8 Email sync / interview prep      | Pending  |
| 9 Analytics / backups              | Pending  |

There are **10 phases total** (0 through 9). Six remain.

## What Phase 2 delivered

- Tables: `profile`, `skills`, `employments`, `work_entries`, `work_entry_skills`, `bullet_variants`.
- `/profile`: header facts, links, education, activities, skill groups, aliases, primary/resume visibility, sort order, CRUD.
- `/work-log`: employments CRUD, work entries CRUD, tech tags, categories, include/pin flags, bullet variants add/approve/delete.
- Dashboard counts and navigation links.
- Seed command: `pnpm db:seed`.
- Seed result: 1 profile, 44 skills, 5 employments, 15 Work Log entries, 34 entry-skill links.
- Seed is idempotent and fills only empty tables.
- Profile education and activities are currently JSON textareas. They are validated, but a richer editor can come later.

## What Phase 3 delivered

- `src/lib/server/latex/escape.ts`: LaTeX escaper for special characters, typography, newlines, and URLs.
- `src/lib/schemas/resume.ts`: Zod resume data model.
- `src/lib/server/latex/render.ts`: Jake-style A4 renderer with header icons, grouped roles, skills, activities, and education.
- `src/lib/server/latex/build.ts`: builds resume data from the profile, employments, work entries, and skills.
- `services/latex/src/server.ts`: `POST /compile` with `tectonic --untrusted --only-cached`, timeouts, line-level log parsing, `pdfinfo` page counts, and structured errors.
- `src/lib/server/latex/compile.ts`: web-side compile client with SHA-256 Redis cache, Zod validation, and one-page enforcement.
- `src/routes/api/latex/compile/+server.ts`: authenticated compile endpoint for the editor.
- `/resume`: CodeMirror LaTeX editor, PDF.js preview, debounced compile, inline errors, download, and version history.
- `resume_templates` and `resume_versions` tables plus migration `0003`.
- Offline Tectonic cache now pre-warms every font size, math-free layout macros, and verifies a second `--only-cached` compile during the image build.

### Phase 3 manual smoke test

```bash
podman build -t trakob-latex:local -f services/latex/Containerfile .
podman run -d --name latex-test -p 18080:8080 --tmpfs /tmp:size=256m --read-only trakob-latex:local
```

Then run the web app with `LATEX_SERVICE_URL=http://127.0.0.1:18080`, open `/resume`, and confirm:

- The generated PDF renders in the preview.
- Editing the source recompiles after the debounce.
- A broken command shows a line-level error.
- Save version creates a row, the history link reloads it, and delete removes it.

Stop the test container with `podman rm -f latex-test`.

## Current verification

- `pnpm check` passes.
- `pnpm lint` passes.
- `pnpm test:unit`: 89 tests pass.
- `pnpm test:integration`: 30 tests pass.
- `pnpm test:e2e`: 2 Playwright tests pass.
- `pnpm build` passes.
- The seeded resume compiles offline in the LaTeX container to one A4 page.
- Authenticated `/resume` and version save/load/delete verified against the test database.

## Local services and commands

Test Postgres and Redis run on:

- Postgres: `postgres://trakob:trakob@127.0.0.1:55432/trakob_test`
- Redis: `redis://127.0.0.1:56379`

Start them:

```bash
podman-compose -f compose.test.yaml up -d
```

`podman-compose` was not on `PATH` in this session even though the containers were already running. Check `podman ps` first; if the command is unavailable, start the two services directly with `podman run` instead of the wrapper.

Useful commands:

```bash
pnpm check
pnpm lint
pnpm test:all
pnpm test:e2e
pnpm build
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Integration tests truncate the test database and leave it empty after the run. Re-run `pnpm db:seed` afterwards if you want seeded data for manual checks. The test database is currently empty after the last full `pnpm test:all`.

## Auth state

- GitHub OAuth is implemented but not configured locally because the client ID/secret are empty.
- Test-only email/password auth is enabled when `NODE_ENV=test` and `E2E=true`; it never works in production.
- `BETTER_AUTH_URL` and `ORIGIN` must exactly match the public origin. Adapter-node builds request URLs from `ORIGIN`; a mismatch with `BETTER_AUTH_URL` makes Better Auth routes fall through to SvelteKit 404s. Locally use `http://127.0.0.1:3100` for both.
- Test auth needs `NODE_ENV=test` and `E2E=true`.
- For a local API session during manual testing, create an auth instance with `buildAuthOptions(env, db)` and call `auth.api.signInEmail({ body, asResponse: true })`; use the returned `better-auth.session_token` cookie.

## Important gotchas

- Use `podman-compose`, not the `podman compose` wrapper on this machine. The wrapper delegates to Docker Compose, sets `oom_score_adj=200`, and breaks rootless Podman health checks.
- Do not use `$lib`; SvelteKit 3 uses `#lib`.
- Do not import `$env/*`; use `src/lib/server/env.ts` (`process.env` + Zod).
- Do not add unnecessary comments. See Rule 34 in `AGENTS.md`.
- `.env.test` is committed and contains only test values.
- Production uses `host.containers.internal` for host Postgres/Redis. Host-side dev uses `127.0.0.1`.
- The current resume reference is `docs/reference/current-resume.pdf`.
- After changing fonts or packages in the LaTeX template, update `services/latex/prewarm.tex` and rebuild the LaTeX image. The build verifies a second `--only-cached` compile; a successful first download is not enough.

## Phase 4 scope

Phase 4 is the job tracker:

1. `jobs` and `job_events` tables plus migration.
2. Kanban board with Saved, Applied, Interviewing, Offer, Rejected.
3. Job detail page with notes, JD text, events, and resume version link.
4. Paste-JD add flow with manual fields.
5. Reminders and follow-up dates.
6. Extension/API-token endpoint with CORS and minimum scopes.

Done when:

- A job moves from Saved to Offer with a linked resume version.
- Token auth, CORS, and 401 behavior are tested.
- Status changes write `job_events` rows.

### Suggested first actions in the next chat

1. `git status`, `podman ps`, `pnpm check`, `pnpm test:all` to confirm the baseline. Re-seed the test database if needed.
2. Read `docs/PLAN.md` Sections 7, 8 (job tracker), 10, and 13.
3. Write the failing tests for job status transitions, event creation, and token auth.
4. Build the data layer before the board UI.
5. Commit each verified sub-task with `git commit -S -m "type(scope): subject"`.

## Manual setup still needed

- GitHub OAuth app with `user:email`.
- Production `.env` with a real `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `OWNER_EMAIL`, GitHub credentials.
- Production Postgres database/role and Redis ACL user.
- AI and embedding keys are not needed until Phases 5–6.
- Email credentials are not needed until Phases 7–8.

## Where to look

- `AGENTS.md` — workflow, Git rules, zero-comments rule.
- `docs/PLAN.md` — full spec.
- `docs/PROGRESS.md` — phase status and evidence.
- `docs/PRODUCTION.md` — deployment checklist.
- `src/lib/server/db/schema.ts` — current database schema.
- `src/lib/server/db/seed.ts` — resume seed data.
- `src/lib/server/auth/` — auth configuration and guards.
- `services/latex/` — Tectonic container and compile service.
- `src/lib/server/latex/` — escaper, renderer, resume builder, compile client.
- `src/routes/(app)/resume/` — resume studio and version history.
