# AGENTS.md

## Project summary

Trakob is a single-user, self-hosted job tracker and AI resume tailor. Read `docs/PLAN.md` first and treat it as the spec. If code and the plan disagree, ask the owner or update both in the same change. `docs/PROGRESS.md` records what is done, and `docs/HANDOVER.md` is the start-here file for a new chat. `docs/PRODUCTION.md` is the production checklist.

The backend is SvelteKit server code (`+server.ts`, `+page.server.ts`, form actions) plus a BullMQ worker. There is no separate Express/Nest/FastAPI server. Long or scheduled work belongs in the worker.

## How to work

1. Work one phase at a time. Do not start the next phase until the current phase is green and the owner confirms.
2. Before each phase, write a short plan covering files, schema changes, tests, and risks.
3. Write the failing test first for pure logic, validation, and server behavior. Then implement until it passes, then refactor.
4. Commit after every distinct, verified sub-task. Do not accumulate large unverified batches.
5. At the end of a phase, report what changed, how to run and test it, and any manual setup the owner must do.

## Tech rules

- TypeScript strict mode. SvelteKit 3 with Svelte 5 runes and `adapter-node`.
- SvelteKit 3 uses `#lib` instead of `$lib`, and configuration lives in `vite.config.ts` instead of `svelte.config.js`.
- Server logic lives in `src/lib/server` and SvelteKit server files. Shared server modules must not import `$app/*` so the worker and scripts can reuse them.
- Postgres via Drizzle with versioned migrations. Never edit the database with ad-hoc SQL outside migrations.
- Redis goes through BullMQ and a small cache helper, always using the `trakob:` prefix.
- Validate all external input and all AI output with Zod. Reject and surface failures; never patch them silently.
- Config comes from validated env vars through `src/lib/server/env.ts`. No secrets in code, logs, or git. Keep `.env.example` current.
- Use Podman, `Containerfile`, and `podman-compose` for local and server containers. The Docker daemon is not required.
- AI calls go through one wrapper in `src/lib/server/ai`. Use structured JSON-schema/tool outputs. Log token usage to `ai_runs`.
- Prefer `process.env` inside shared server modules. Do not import `$env/*`; it is deprecated in SvelteKit 3.

## Auth rules

- Use Better Auth with GitHub OAuth. Do not write custom password, session, or token logic.
- Only `OWNER_EMAIL` may create an account. Guard every route in `hooks.server.ts`; unauthenticated API calls return 401.
- API tokens for the browser extension are hashed at rest and scoped to the minimum endpoints.
- GitHub OAuth must request the `user:email` scope.

## Resume and AI rules

- The resume is rendered from structured data into the LaTeX template. Preserve section order and the one-page limit.
- Escape all user text for LaTeX before insertion. Keep unit tests for the escaper.
- The AI must never invent employers, titles, dates, skills, or metrics. Implement the validators in code and test them with adversarial examples.
- Every generated bullet stores its `entryId`. Show a change summary and per-bullet accept/reject diff.
- Cover letters, cold emails, and STAR stories may only use facts from the Work Log and the job description. Cite source entries.

## LaTeX service rules

- Run Tectonic with `--untrusted --only-cached`, no network, resource limits, read-only filesystem, and a non-root user.
- Pre-warm the Tectonic cache during the image build and verify a compile with networking disabled.
- Return structured errors with line and message for the editor, plus page count.

## Email and outreach rules

- Never auto-send cold emails. Every send needs explicit approval in the UI.
- Enforce the daily send cap and per-domain throttle in server code.
- Implement the `EmailProvider` interface; IMAP/SMTP is the default.
- Email-to-status sync only proposes changes unless the owner enables auto-apply for high-confidence matches.

## Jobs data rules

- Use only official APIs and public job-board endpoints: Adzuna, Remotive, RemoteOK, Himalayas, and public Greenhouse/Lever/Ashby boards.
- Do not scrape LinkedIn, Naukri, or any site whose terms forbid it.

## Quality bar

- Tests required for: LaTeX escaper, tailoring validators, JD-to-entry scoring, status-sync classifier parsing, and backup/restore.
- Run type-check, lint, and tests before saying a phase is done.
- Handle errors visibly in the UI. No silent failures.
- Keep forms keyboard-friendly and accessible.

## Testing and TDD

- Unit tests: `pnpm test:unit` (Vitest, co-located or under `tests/unit`).
- Integration tests: `pnpm test:integration` (real disposable Postgres and Redis).
- End-to-end tests: `pnpm test:e2e` (Playwright).
- Full gate: `pnpm check && pnpm lint && pnpm test:all && pnpm build`.
- Test first: write the failing assertion, watch it fail for the right reason, then implement.
- Use fixtures for job-source adapters, email classifiers, LaTeX logs, and AI outputs.
- Mock the AI provider in unit tests; integration tests must not require a live AI key.
- Playwright may use Better Auth email/password only when `NODE_ENV=test` and `E2E=1`. Production must never enable it.

## Git and commits

- Commit as often as possible with meaningful changes. Never accumulate large, monolithic batches. Commit immediately after every distinct, verified sub-task, component, bug fix, or UI tweak passes checks.
- One distinct change per commit. Keep each commit focused on a single logical change or feature component.
- Use Conventional Commits: `type(scope): subject` or `type: subject`, using `feat`, `fix`, `perf`, `refactor`, `docs`, `style`, `test`, or `chore`.
- Keep the subject concise, in all lowercase, and without a trailing period.
- The subject line is the complete commit message. Never add a commit body, `Co-Authored-By`, or any AI/assistant trailer.
- Run the relevant build, lint, and type checks before committing so every commit in history builds cleanly.

## Zero comments in code (Rule 34)

- Do not add comments when generating code unless one is absolutely necessary. A comment earns its place only by carrying something the code cannot, such as a schema trap, a shared DB constraint, or a non-obvious decision.
- Never add comments that restate the next line, name a function above its declaration, act as section banners inside a function, narrate a change, or explain a language/library feature.
- Preserve existing comments in pre-existing code, but prefer a clearer name or smaller function over a comment.

## Do not

- Do not add a separate API server, Next.js, or extra databases.
- Do not store plaintext credentials or tokens.
- Do not expose Postgres, Redis, or the LaTeX service publicly.
- Do not add features outside `docs/PLAN.md` without asking.
