# Trakob

Single-user, self-hosted job tracker and AI resume tailor. SvelteKit 3 server routes are the API; a BullMQ worker handles scheduled and long-running work; a sandboxed Tectonic service compiles LaTeX resumes.

`docs/PLAN.md` is the specification. `AGENTS.md` records how changes are made.

- [Plan](docs/PLAN.md)
- [Progress](docs/PROGRESS.md)
- [Handover for the next chat](docs/HANDOVER.md)
- [Production checklist](docs/PRODUCTION.md)

## Requirements

- Node.js 22.17+ (24 LTS recommended)
- pnpm 10+
- Postgres 17
- Redis 7
- Podman 5+ and `podman-compose` for local services, image builds, and deployment

## Local setup

```bash
cp .env.example .env
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
```

`pnpm db:seed` loads the resume appendix into an empty database: profile, 44 skills, 5 employments, and 15 Work Log entries. It only fills empty tables, so it will not overwrite edits.

For host-side development against the disposable test services, set these in `.env`:

```dotenv
DATABASE_URL=postgres://trakob:trakob@127.0.0.1:55432/trakob_test
REDIS_URL=redis://127.0.0.1:56379
BETTER_AUTH_URL=http://localhost:3000
```

The app is at `http://localhost:3000`. Health is at `http://localhost:3000/api/health`. After signing in:

- `/profile` — header, links, education, activities, and skill vocabulary
- `/work-log` — employments, Work Log entries, tech tags, categories, and bullet variants

## GitHub OAuth

Create a GitHub OAuth app at `https://github.com/settings/developers`.

- Development callback: `http://localhost:3000/api/auth/callback/github`
- Production callback: `https://your-domain/api/auth/callback/github`
- Request the `user:email` scope. Better Auth requests it by default for GitHub.

Set:

```dotenv
BETTER_AUTH_SECRET=<at-least-32-random-characters>
BETTER_AUTH_URL=http://localhost:3000
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
OWNER_EMAIL=dushmanta0511@gmail.com
```

`BETTER_AUTH_URL` must exactly match the public origin. Better Auth mounts its routes only when the request origin matches this value, so a mismatch causes `/api/auth/*` to fall through to the SvelteKit 404 page.

Only `OWNER_EMAIL` may create an account. Non-owner sign-ins are rejected by the database hook and redirected back to the login screen.

The worker health endpoint runs separately:

```bash
pnpm worker
curl http://localhost:3001/health
```

The LaTeX service runs locally with:

```bash
pnpm latex
curl http://localhost:8080/health
```

## Test services

Local tests expect Postgres on `127.0.0.1:55432` and Redis on `127.0.0.1:56379`. Start them with `podman-compose`:

```bash
podman-compose -f compose.test.yaml up -d
```

If `podman-compose` is not installed, use the direct `podman run` commands below or install it with `pipx install podman-compose`.

With Podman:

```bash
podman run -d --name trakob-test-db \
  -e POSTGRES_USER=trakob \
  -e POSTGRES_PASSWORD=trakob \
  -e POSTGRES_DB=trakob_test \
  -p 55432:5432 docker.io/library/postgres:17-alpine

podman run -d --name trakob-test-redis \
  -p 56379:6379 docker.io/library/redis:7-alpine
```

## Verification

```bash
pnpm check
pnpm lint
pnpm test:all
pnpm build
```

## Deployment

Copy `.env.example` to `.env`, fill the secrets, create the `trakob` database and `trakob_app` role on the host Postgres, create the Redis ACL user, then:

```bash
podman-compose -f compose.yaml up -d --build
```

Use `podman-compose` rather than the `podman compose` wrapper on hosts where the Docker Compose provider sets `oom_score_adj`; that provider can break container health checks under rootless Podman.

Only the web service should be reachable through the reverse proxy. Postgres, Redis, and the LaTeX service stay off the public interface.
