# Pi overlay for the production stack

`docker-compose.pi.yml` is the compose overlay that runs Minishift on the owner's Raspberry Pi
(`piserver`), published at https://minishift.campsitestudios.net through a Cloudflare Tunnel.
It is layered on the repo's `docker-compose.prod.yml`:

```
cd ~/minishift
C="docker compose -p minishift -f docker-compose.prod.yml -f ../minishift-deploy/docker-compose.pi.yml --env-file ../minishift-deploy/.env.prod"
$C ps
```

The copy that runs is `~/minishift-deploy/docker-compose.pi.yml` on the Pi. This file is the
tracked copy of it (committed 8 October 2026); when one changes, change the other.

## What it adds

- Local image builds for the scheduler, backend and client (`:pi` tags). The GHCR images are
  private, so the Pi builds from its own checkout of an approved SHA.
- The web client, built with `REACT_APP_BACKEND_URL=/api` so every call is same-origin, and
  `REACT_APP_EARLY_ACCESS` taken from `EARLY_ACCESS` in `.env.prod`.
- A `documents` volume at `/app/storage` for uploaded HR documents (`STORAGE_DRIVER=local`).
- A dedicated `cloudflared` container. The tunnel routes `/api/*` to the backend and everything
  else to the client, so the browser sees one origin and the session cookie stays first-party.
  Nothing publishes a port on the LAN.

## What stays on the Pi and is never committed

The overlay itself holds no secret. Everything secret is read from files that live only on the Pi:

| Path on the Pi                    | Holds                                                                                        |
| --------------------------------- | -------------------------------------------------------------------------------------------- |
| `~/minishift-deploy/.env.prod`    | `POSTGRES_PASSWORD`, `JWT_SECRET`, `CORS_ORIGIN`, `TRUST_PROXY` (measured: `1`), `LOG_LEVEL` |
| `~/minishift-deploy/cloudflared/` | The tunnel credentials file and its `config.yml` (owned by uid 65532, the cloudflared user)  |

`.env.prod` is mode 600 and matches `.env.prod.example` at the repo root. The compose files
read it with `--env-file`; the backend's optional email and storage variables (`EMAIL_*`,
`RESEND_API_KEY`, `STORAGE_*`) go in the same file when they are switched on
(`docs/DEPLOY.md` §9 and §10).

## Deploying, rolling back, backups

The full runbook (dump first, tag the running images, check out exactly the approved SHA, build
one image at a time with `--pull`, `up -d --no-build`, then `readyz`) is `~/minishift-deploy/README.md`
on the Pi and is summarised in `docs/DEPLOY.md`. Nightly dumps come from `pi-backup.timer`
(03:20 plus up to 10 minutes, Australia/Sydney) into `~/minishift-deploy/backups/` and a restic
repository on the same SD card; keep a copy of any dump you need off the Pi.

Restoring a dump into a fresh Postgres (a throwaway stack for a rehearsal, or a replacement for
the Pi): every dump taken since migration 016 carries `GRANT ... TO minishift_tenant`, and roles
are not part of a dump, so create the role first or the restore reports
`role "minishift_tenant" does not exist` on every grant:

```
psql -U minishift -d postgres -c "CREATE ROLE minishift_tenant NOLOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT"
psql -U minishift -d minishift -v ON_ERROR_STOP=1 < minishift-pre-<sha>-<timestamp>.sql
```

If the target database was created by `docker-compose.prod.yml`, `init.sql` has already built the
schema there: drop and recreate the database before the restore. See `docs/HARDENING.md`
("Backups once 016 is applied").
