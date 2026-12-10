# Production Checklist

This covers everything that exists through **Phase 2**. Phases 3–9 are still pending; update this file as each phase lands.

Production target: one private VPS, Podman, existing Postgres and Redis, one owner account.

## 1. Prerequisites

- VPS with at least 4 GB RAM (8 GB preferred for the LaTeX build).
- Podman 5+ and `podman-compose`.
- Postgres 17 reachable from Podman containers.
- Redis 7 reachable from Podman containers.
- Domain and TLS via an existing reverse proxy or Caddy.
- GitHub OAuth app.
- SSH access and a non-root deploy user with Podman access.

Install `podman-compose` if it is not packaged:

```bash
pipx install podman-compose
```

## 2. Postgres

Create a dedicated role and database:

```bash
sudo -u postgres psql
```

```sql
CREATE ROLE trakob_app LOGIN PASSWORD 'REPLACE_WITH_STRONG_PASSWORD';
CREATE DATABASE trakob OWNER trakob_app;
\q
```

Allow Podman containers to reach Postgres:

- Keep the host firewall closed to `5432`.
- Set `listen_addresses` to include the host gateway/Podman bridge address.
- Add a `pg_hba.conf` rule for the Podman subnet, not the public internet.
- Find the subnet with:

```bash
podman network inspect podman | grep subnet
```

Reload Postgres after changing `pg_hba.conf`.

The app URL will look like:

```dotenv
DATABASE_URL=postgres://trakob_app:REPLACE_WITH_STRONG_PASSWORD@host.containers.internal:5432/trakob
```

pgvector is not required in v1. Embeddings are stored as `double precision[]`.

## 3. Redis

Create an ACL user. BullMQ needs key access and pub/sub channels:

```bash
redis-cli
```

```text
ACL SETUSER trakob_app on >REPLACE_WITH_STRONG_PASSWORD ~trakob:* &* +@all
ACL SAVE
```

The app URL will look like:

```dotenv
REDIS_URL=redis://trakob_app:REPLACE_WITH_STRONG_PASSWORD@host.containers.internal:6379/0
REDIS_PREFIX=trakob:
```

Keep Redis off the public interface. Firewall `6379` and use the ACL.

## 4. Repository and environment

```bash
git clone git@github.com:dushmanta05/trakob.git
cd trakob
```

Create `.env` from the example:

```bash
cp .env.example .env
```

Required values:

```dotenv
NODE_ENV=production
PORT=3000
HOST=0.0.0.0
ORIGIN=https://jobs.example.com
APP_TIMEZONE=Asia/Kolkata

DATABASE_URL=postgres://trakob_app:...@host.containers.internal:5432/trakob
REDIS_URL=redis://trakob_app:...@host.containers.internal:6379/0
REDIS_PREFIX=trakob:

BETTER_AUTH_SECRET=<at-least-32-random-characters>
BETTER_AUTH_URL=https://jobs.example.com
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
OWNER_EMAIL=dushmanta0511@gmail.com

E2E=false
```

`BETTER_AUTH_URL` must exactly match the public origin. Do not include a trailing slash.

Generate a secret:

```bash
openssl rand -base64 48
```

## 5. GitHub OAuth app

Create an OAuth app at `https://github.com/settings/developers`.

- Homepage URL: `https://jobs.example.com`
- Callback URL: `https://jobs.example.com/api/auth/callback/github`
- Scope: `user:email` (Better Auth requests it by default for GitHub).

Only `OWNER_EMAIL` may create an account.

## 6. Build and start

```bash
podman-compose -f compose.yaml build
podman-compose -f compose.yaml up -d
```

Compose starts:

- `migrate` — applies Drizzle migrations, then exits.
- `web` — SvelteKit app on the published port.
- `worker` — health server and future BullMQ jobs.
- `latex` — Tectonic service on the internal network only.

Do not use the `podman compose` wrapper here if it delegates to the Docker Compose provider and sets `oom_score_adj`; use `podman-compose`.

## 7. Seed the resume

Phase 2 seed is idempotent and only fills empty tables:

```bash
podman-compose -f compose.yaml run --rm migrate pnpm db:seed
```

Expected result:

```json
{ "profile": 1, "skills": 44, "employments": 5, "workEntries": 15 }
```

Then sign in, open `/profile` and `/work-log`, and correct the seeded GitHub/LinkedIn/portfolio URLs if needed.

## 8. Health checks

```bash
curl -fsS https://jobs.example.com/api/health
podman ps
podman-compose -f compose.yaml logs -f web
podman-compose -f compose.yaml logs -f worker
```

Web health must be `200` with `status: "ok"`.

Inside the web container, the LaTeX service should answer:

```bash
podman exec trakob_web_1 node -e "fetch('http://latex:8080/health').then(r=>console.log(r.status))"
```

## 9. Reverse proxy

Caddy example:

```caddyfile
jobs.example.com {
	encode zstd gzip
	reverse_proxy 127.0.0.1:3000
}
```

If using an existing Nginx proxy, proxy to `127.0.0.1:3000` and preserve the `Host` and `X-Forwarded-Proto` headers.

## 10. Firewall and host security

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

- Do not expose `5432`, `6379`, `8080`, or `3001`.
- Use SSH keys; disable password login.
- Enable unattended security updates.
- Keep `.env` owned by the deploy user with mode `600`.
- Do not commit `.env`, backup keys, or Gmail/IMAP credentials.

## 11. Backups until Phase 9

The encrypted nightly backup job lands in Phase 9. Until then, take a manual dump from the host. Use a host-reachable URL, not `host.containers.internal`:

```bash
pg_dump "postgres://trakob_app:REPLACE_WITH_PASSWORD@127.0.0.1:5432/trakob" \
	| gzip > "trakob-$(date +%F).sql.gz"
```

Store it off-server. Test the restore procedure before relying on it.

## 12. Upgrade procedure

```bash
git pull --ff-only
podman-compose -f compose.yaml build
podman-compose -f compose.yaml up -d
```

The `migrate` service applies new migrations on every `up`.

Re-run the seed only if you want to fill a new empty database. It will not overwrite edited rows.

## 13. Restore procedure

Create a scratch database first and verify the dump:

```bash
createdb trakob_restore
gunzip -c trakob-YYYY-MM-DD.sql.gz | psql trakob_restore
```

Point a temporary app instance at the scratch database or inspect the tables directly. Do not overwrite production until the restore is verified.

## 14. Troubleshooting

### `/api/auth/*` returns the SvelteKit 404 page

`BETTER_AUTH_URL` does not match the request origin. Set it to the exact public origin, without a trailing slash.

### Containers are marked unhealthy but respond

Check `podman inspect --format '{{.HostConfig.OomScoreAdj}}' <container>`. If it is `200` and you are rootless, use `podman-compose` instead of the Docker Compose provider.

### Database connection fails from a container

- Use `host.containers.internal`, not `localhost`.
- Confirm Postgres listens on the Podman bridge.
- Confirm `pg_hba.conf` allows the Podman subnet.
- Confirm the host firewall does not block the container path.

### Redis authentication fails

- Confirm the ACL username is `trakob_app`.
- Confirm `REDIS_URL` uses the same password.
- Confirm the key pattern is `~trakob:*` and BullMQ can publish on channels.

### LaTeX service fails offline

- The image must be rebuilt so `tectonic prewarm.tex` runs at build time.
- The runtime uses `tectonic --untrusted --only-cached`.
- `/tmp` and `/home/tectonic/.cache/fontconfig` are tmpfs mounts.

### Work Log or profile is empty after tests

Integration tests truncate the test database. Re-run:

```bash
pnpm db:seed
```

### Test auth in production

`NODE_ENV=production` disables test auth even if `E2E=true`. Keep `E2E=false` in production.

## 15. Remaining production work

- Phase 3: LaTeX service compile endpoint, editor, preview, versions.
- Phase 4: job tracker + extension token endpoint.
- Phase 5: AI keys, embeddings, tailoring validation.
- Phase 6: job-source API keys and daily scheduler.
- Phase 7: email provider credentials, send caps, cover letters.
- Phase 8: mailbox sync and interview prep.
- Phase 9: encrypted backups, restore test, analytics views, retention job.
- Add monitoring and alerting for `/api/health`, worker health, backup failures, and disk space.
