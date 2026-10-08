# Minishift — Deploy Configuration (#8)

> How Minishift is deployed: Docker images to GHCR, the product app, the marketing site, the Python scheduler, and Stripe webhooks.
> Audience: engineering. This is the deploy runbook for M1 → production.
>
> **Live deployment (checked 4 October 2026).** Production is not the Vercel + Railway layout in §2–§4. It is the owner's Raspberry Pi: a checkout of this repo at `~/minishift`, run as compose project `minishift` from `docker-compose.prod.yml` plus an overlay, `~/minishift-deploy/docker-compose.pi.yml` (a tracked copy is [`deploy/pi/docker-compose.pi.yml`](../deploy/pi/docker-compose.pi.yml), committed 8 October 2026). The overlay builds the backend, client and scheduler images on the Pi (`:pi` tags), adds the nginx client container and a `cloudflared` tunnel, and keeps HR documents in a `documents` volume. The site is https://minishift.campsitestudios.net. The marketing site is on Cloudflare Pages (`s72-minishift-site.pages.dev`), not Vercel. The Vercel sections are kept as the earlier plan and as a fallback.

---

## Architecture

```
                    ┌──────────────────┐
                    │   Vercel (app)   │  ← Vite client, static SPA only
                    │ minishift-zeta   │
                    │   .vercel.app    │
                    └────────┬─────────┘
                             │  /api/*  rewrite (keeps the session cookie
                             │          first-party -- see §2.1)
                             ▼
                    ┌──────────────────┐
                    │  Backend host    │  ← Express + Postgres + Redis
                    │  (self-hosted)   │    docker-compose.prod.yml
                    └──────────────────┘

                    ┌──────────────────┐
                    │  Vercel (site)   │  ← Vite marketing landing page
                    │  minishift.app   │    (separate Vercel project)
                    └──────────────────┘

┌──────────────────────────────────────────────────────┐
│  Railway / Render / Fly (scheduler + worker)          │
│  ┌──────────────────────┐  ┌──────────────────────┐ │
│  │ Python auto-scheduler│  │  Cron jobs            │ │
│  │ (OR-Tools)           │  │  - retention purge    │ │
│  │ SCHEDULER_URL        │  │  - trial expiry email │ │
│  └──────────────────────┘  └──────────────────────┘ │
└──────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────┐
│  Infrastructure                                       │
│  ┌──────────┐  ┌──────────┐  ┌────────────────────┐ │
│  │ Postgres │  │  Redis   │  │  Stripe (webhooks)  │ │
│  │ (managed)│  │ (managed)│  │  → /billing/webhook │ │
│  └──────────┘  └──────────┘  └────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

---

## 1. Docker Images → GHCR

The project already has CI/CD via GitHub Actions (`.github/workflows/`). Images are published to GitHub Container Registry.

### Images

| Image                 | Dockerfile                                             | Purpose                                       |
| --------------------- | ------------------------------------------------------ | --------------------------------------------- |
| `minishift-server`    | `server/Dockerfile`                                    | Express API server                            |
| `minishift-client`    | `client/Dockerfile`                                    | Vite static build (served by nginx or Vercel) |
| `minishift-scheduler` | `server/microservices/python-autoscheduler/Dockerfile` | Python OR-Tools scheduler                     |

### Local dev

```bash
docker-compose up -d  # Postgres + Redis + server + client + scheduler
```

---

## 2. Vercel — Product App (frontend only)

**Vercel hosts the Vite-built client as a static SPA. It does not host the backend.**

An earlier draft of this document described deploying the Express server as
Vercel serverless functions. That is not viable and was never built — there is
no `api/` directory in the repo. The server holds a `pg` pool, an `ioredis`
connection and Redis-backed sessions, and it calls a long-running Python
OR-Tools process. Serverless functions are short-lived and horizontally
recycled, so the pools thrash and the scheduler has nowhere to live.

The backend therefore runs on its own host (§2.3). Vercel reaches it through a
rewrite.

### 2.1 Why the `/api` rewrite, not a direct cross-origin call

The session cookie is `HttpOnly`, `SameSite=Lax`, `Secure` in production
(`server/src/controllers/auth.controller.ts`). If the browser called the
backend directly on another domain, every request would be **cross-site** and
the browser would simply not attach that cookie — login would appear to
succeed and every subsequent call would 401.

So the client is built with `REACT_APP_BACKEND_URL=/api`, making every call
same-origin to the Vercel domain, and `vercel.json` proxies `/api/*` through to
the backend. The browser only ever sees one origin, so the cookie is
first-party and works normally.

This relies on the server dual-mounting every router under `/api/*`
(`server/src/app.ts`), which it does.

### 2.2 `vercel.json` (root) — as deployed

```json
{
  "buildCommand": "npm install --prefix client && npm run build --prefix client",
  "outputDirectory": "client/build",
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://<BACKEND_HOST>/api/:path*"
    },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

Both rewrites matter, and the order matters:

- The `/api` rule must come first, or the SPA fallback swallows API calls.
- The `/(.*)` → `/index.html` fallback is what makes a hard refresh on a deep
  route such as `/roster` work instead of 404ing.

`<BACKEND_HOST>` is currently the placeholder `backend.invalid` (a reserved TLD
per RFC 2606, guaranteed never to resolve). While it is a placeholder the site
loads and routes correctly but every API call returns **502** — this is the
expected, self-announcing failure mode rather than a silent one. Replace it and
redeploy to finish the wiring.

### 2.3 Environment variables

Only one variable belongs on Vercel. Everything else is backend configuration
and belongs on the backend host — putting `DATABASE_URL` or `STRIPE_SECRET_KEY`
into a client build would inline the secret into a public JavaScript bundle.

**Vercel (all environments):**

```
REACT_APP_BACKEND_URL=/api
```

Note that `REACT_APP_*` values are baked in at build time, not read at runtime.
Changing one requires a redeploy.

The client builds with Vite, which only exposes prefixed variables to the
bundle: `client/vite.config.ts` sets `envPrefix: ['VITE_', 'REACT_APP_']`, so
the Create React App names above, the Dockerfile build args and the Pi
overlay keep working unchanged. Any variable with either prefix ends up in
public JavaScript, so never give a secret one of those names.

**Backend host** — see `.env.example` for the full list. The two that are
specific to this topology:

```
CORS_ORIGIN=https://<your-app>.vercel.app   # the Vercel origin, checked by enforceSameOrigin
TRUST_PROXY=<count>                         # hop count, not `true` -- must be measured, see below
```

`TRUST_PROXY` must equal the real number of proxies in front of the app, and it
has to be measured rather than guessed. Left at `0` behind a proxy, every
request appears to come from the proxy and one abuser exhausts the shared rate
limit for everyone. Set too high — or set to the `true` that tutorials suggest —
a client can forge `X-Forwarded-For` and evade the limit entirely.

The count is not simply `1`. Vercel's rewrite appends one hop, and a tunnel
daemon in front of the backend (Cloudflare Tunnel, Tailscale Funnel) may append
another. Measure it against the topology actually deployed: hit an endpoint
that echoes `req.ip` from the public URL and raise the value until `req.ip` is
your real client address and no higher.

### 2.4 Running without Stripe

`loadRequiredEnv` accepts Stripe being either **fully** configured or **wholly
absent**, and refuses to boot on anything in between (a half-configured account
means checkout that 500s and webhooks that cannot be verified).

With Stripe wholly absent, the server logs a loud `Billing is DISABLED` warning
at boot and **both** billing gates open:

- `requireActiveSubscription` treats every company as active (no 402).
- `requirePlan` passes every check, so the Pro-only modules — HR, policies —
  are reachable on any plan.

Know what that means commercially: soft-launch venues get the Pro feature set
for free, and switching Stripe on later will start returning 402 to those same
users on the same screens. Either place them on a Pro plan when billing goes
live, or tell them up front that HR is a paid module they are previewing.

This is the supported configuration until Stripe live mode (#76). The ABN is no
longer a blocker — 76 741 354 178 is active (see `docs/ABN_APPLICATION.md`). What
remains is a **business bank account**, which Stripe needs before it will pay out.

Note that sandbox/test price IDs are **not** valid in live mode. Whatever
`stripe-bootstrap.ts` prints against a test key must be re-generated against the
live key; do not copy sandbox `price_...` values into `.env.prod`.

### 2.5 The backend host

`docker-compose.prod.yml` runs the API, Postgres, Redis and the scheduler. It
deliberately does **not** run the frontend — Vercel serves that, and a second
copy here would give the app two origins and break the session cookie.

```bash
cp .env.prod.example .env.prod    # fill in the four required values
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
docker compose -f docker-compose.prod.yml logs -f backend
```

Every secret uses compose's `${VAR:?message}` form, so a missing value aborts
with a named error instead of silently starting with a default password on an
internet-reachable host. Postgres and Redis publish no host ports at all; only
the backend does, bound to `127.0.0.1` by default so a tunnel daemon on the
host can reach it while the LAN cannot.

Images are published multi-arch (`linux/amd64,linux/arm64`), so a Raspberry Pi
can pull them directly. Note that `docker-publish.yml` only runs on pushes to
`main` — `:latest` will not contain work sitting on an unmerged branch. Pin
`IMAGE_TAG` to a short SHA when you need a specific build.

---

## 3. Vercel — Marketing Site

Separate Vercel project for `minishift-site/`.

### Setup

1. **Vercel project:** Import the repo, set root directory to `minishift-site`.
2. **Framework:** Vite
3. **Build command:** `npm run build`
4. **Output directory:** `dist`

### Environment variables

```
VITE_APP_URL=https://minishift.app
```

### Domain

Both Vercel projects can share a domain:

- App: `app.minishift.app` or `minishift.app`
- Site: `minishift.app` (root domain)

Configure in Vercel → Domains.

---

## 4. Railway — Python Scheduler

The OR-Tools auto-scheduler runs as a separate service.

### Setup

1. **Railway project:** New project, deploy from GitHub.
2. **Root directory:** `server/microservices/python-autoscheduler`
3. **Start command:** `python main.py` (or as defined in the Dockerfile)
4. **Port:** `3081`

### Environment variables

```
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
PORT=3081
```

### Cron jobs (Railway cron or external)

- **Retention purge:** `POST /api/monitor/retention/purge` with `CRON_SECRET` header — daily at 3am AEST. Only once Monitor is enabled (`MONITOR_ENABLED=true`); until then every `/api/monitor` path is a 404.
- **Trial expiry emails:** `POST /api/billing/trial-expiry-check` with `CRON_SECRET` — daily at 9am AEST.

---

## 5. Stripe billing

Minishift is a free early access build until the owner turns it off. Early
access wins over Stripe: while it is on, checkout is refused (409) and every
payment gate is open even with all the Stripe variables set.

### Going live

1. Create the two prices in Stripe **live** mode (Small A$29/month, Pro
   A$69/month, AUD, monthly). Test-mode `price_...` ids do not exist in live
   mode.
2. Add a live webhook endpoint (Dashboard, Developers, Webhooks):
   - **URL:** `https://minishift.campsitestudios.net/api/billing/webhook`
   - **Events:** `checkout.session.completed`,
     `customer.subscription.created`, `customer.subscription.updated`,
     `customer.subscription.deleted`. The handler re-reads the subscription
     from Stripe for each, so payment failures arrive as
     `customer.subscription.updated` (status `past_due`, then `unpaid` or
     `canceled` once Stripe's retries run out).
3. Backend environment (`.env.prod`), all at once:
   `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (the endpoint's signing
   secret), `STRIPE_SMALL_PRICE_ID`, `STRIPE_PRO_PRICE_ID`,
   `APP_URL=https://minishift.campsitestudios.net`, `EARLY_ACCESS=false`.
   The compose file must pass each one through to the backend container.
4. Rebuild the frontend with the build arg `REACT_APP_EARLY_ACCESS=false`.
   It is baked in at build time; an existing image keeps showing early
   access. The client needs no Stripe ids: it sends `small` or `pro` and the
   server maps that to a price.
5. Flip 3 and 4 together. Server off with the client still on sends a
   company whose trial has ended to the Early access page with no way to pay.

The billing portal (Manage subscription) needs no Dashboard set-up: on first
use the server creates its own portal configuration in that mode (card
update, invoices, Small/Pro switch, cancel at the end of the paid month) and
reuses it after that.

### Local testing (test mode)

```bash
stripe listen --forward-to localhost:3080/api/billing/webhook   --events checkout.session.completed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted
```

`stripe listen --print-secret` gives the `whsec_...` value for
`STRIPE_WEBHOOK_SECRET`; use a test-mode `sk_test_...` key and set
`EARLY_ACCESS=false` on the server and `REACT_APP_EARLY_ACCESS=false` for the
client. Screenshots of a full test-mode run are in `docs/screenshots/billing/`.

---

## 6. Postgres + Redis

### Managed options

| Provider | Postgres | Redis            | Notes                                      |
| -------- | -------- | ---------------- | ------------------------------------------ |
| Railway  | Yes      | Yes              | Simplest — one platform for scheduler + DB |
| Render   | Yes      | Yes              | Free tier available                        |
| Fly.io   | Yes      | Via Upstash      | —                                          |
| Supabase | Yes      | No (use Upstash) | Managed Postgres with connection pooling   |
| Aiven    | Yes      | Yes              | —                                          |

**Recommendation for M1:** Railway (scheduler + Postgres + Redis on one platform) or Render (free tier to start).

### Connection strings

```
DATABASE_URL=postgresql://user:pass@host:5432/minishift?sslmode=require
REDIS_URL=redis://user:pass@host:6379
```

---

## 7. Pre-deploy Checklist

- [ ] All env vars set where the stack runs: `.env.prod` on the Pi (backend, scheduler, `EARLY_ACCESS`), the client build args in the Pi overlay (`REACT_APP_BACKEND_URL`, `REACT_APP_EARLY_ACCESS`), and the marketing site's Cloudflare Pages build variables
- [ ] Only when free early access is switched off (§5): Stripe webhook endpoint configured + tested
- [ ] Only when free early access is switched off (§5): Stripe products/prices created in live mode (#1)
- [ ] Only when free early access is switched off (§5): `STRIPE_SECRET_KEY` is a live key (not test mode)
- [ ] `JWT_SECRET` is a strong random string (not the dev default)
- [ ] `CORS_ORIGIN` set to the production domain
- [x] Document storage decided (#86, 8 October 2026): Cloudflare R2 through the S3 adapter (§10), once the owner creates the bucket. Until then the Pi runs `STORAGE_DRIVER=local` with the overlay's `documents` volume at `/app/storage`, so uploads survive a container replacement.
- [x] Email provider decided (#73, 8 October 2026): Resend from a sender under `campsitestudios.net` (§9). Production stays on `EMAIL_TRANSPORT=log` until the owner adds the key to `.env.prod`.
- [ ] Database migrations applied (the backend applies `db/init.sql` and `db/migrations/*.sql` on boot, 002 to 016 at the time of writing)
- [ ] `npm --prefix server test` green (68 suites, 625 tests on 4 October 2026), client tests green, both type checks clean
- [ ] Landing site builds and renders correctly
- [ ] Signup flow works end-to-end (under free early access there is no trial or card step)
- [ ] Only when free early access is switched off (§5): Stripe checkout → webhook → subscription active flow works
- [ ] DNS configured (if using custom domain)

---

## 8. Post-deploy Verification

1. Visit the landing site → the main button does what the site's build intends (signup, or register interest while accounts are not open).
2. Sign up → under free early access there is no trial banner; with early access off, the trial banner shows "14 days remaining."
3. Create a roster → publish → no errors.
4. Go to `/billing` → the free early access page; with early access off, the trial status.
5. Only with early access off: trigger a Stripe checkout (test mode first, then live) → subscription activates.
6. `GET /api/monitor/self` with no session → 404 while `MONITOR_ENABLED` is unset (the default), 401 once it is `true`. (There is no `/api/monitor/health` route; it answers 404 either way.)
7. Check the logs for errors: `docker logs --since 10m minishift-backend` on the Pi.
8. Installable app: `curl -sI https://minishift.campsitestudios.net/manifest.webmanifest` answers `200` with `content-type: application/manifest+json` and `cache-control: no-cache`, and `https://minishift.campsitestudios.net/icons/icon-192.png` answers `200` with `content-type: image/png`. In Chrome, open DevTools, Application, Manifest: no errors, and the Installability section lists no problems. If the Pi overlay supplies its own nginx config instead of `client/nginx.conf`, copy the two `location` blocks for `/manifest.webmanifest` and `/icons/` from that file.
9. Calendar feed: `curl -s -o /dev/null -w '%{http_code}' https://minishift.campsitestudios.net/api/calendar/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.ics` prints `404` with the text `Not found`, not `200` (a `200` would be the SPA's `index.html`, meaning the tunnel does not route `/api/calendar/` to the backend). Then, in the app, open My Profile, create a calendar link, and fetch it with `curl`: the body starts `BEGIN:VCALENDAR`. `APP_URL` should be set in `.env.prod` to the public origin (`https://minishift.campsitestudios.net`); the link is built from it, and when it is empty the server falls back to `CORS_ORIGIN`.
10. Calendar feed logs: `docker logs --since 10m minishift-backend | grep -c '/calendar/'` may match, but no line may contain a 43-character token (the server prints `/calendar/[redacted].ics`). The tunnel sends `/api/*` straight to the backend, so the client's nginx never sees the URL; Cloudflare's own logs do record it, which is why the link is revocable (see the Phase 3 deploy note).
11. Audit trail: change a shift's end time in the app, then open Audit trail (managers and the owner): the change is the top row. `AUDIT_RETENTION_DAYS` is read at boot; the daily purge logs `audit events past retention deleted` only when it deletes something.
12. Timecards: as an employee, Timecards, Clock in, Clock out; as a manager, approve it and download the preview CSV for the week. `GET /api/timecards` with an employee's cookie answers `403`.
13. Analytics: sign in as a manager, open Analytics: the tiles and charts load, and `curl` with an employee's cookie to `/api/analytics/overview` answers `403`.
14. Notifications: assign a published shift to a test employee, sign in as them: the bell shows 1 and the list says `You have a new shift`. With `EMAIL_TRANSPORT=log` the backend logs one `email not sent: log-only transport` line of kind `notification`.
15. Deleting a workspace (done by hand, on request): the audit table refuses deletes, so a company's events must be removed with the purge flag set, in the same transaction: `BEGIN; SET LOCAL minishift.audit_purge = 'on'; DELETE FROM companies WHERE id = '<uuid>'; COMMIT;`.

---

## 9. Email: Resend

Decided 8 October 2026 (#73, MS-10). Outbound mail goes through
[Resend](https://resend.com) from a sender under `campsitestudios.net`, which
is already a verified domain in the studio's Resend account. Its SPF and DKIM
records are in place, so **no DNS change is needed**; a sender under any other
domain would need that domain verified first.

The code is in `server/src/services/email.service.ts` (`ResendTransport`:
plain text only, one HTTPS call per message, 10 s timeout, no retries because
Resend queues). Every message a user triggers (roster notices, password
resets, staff invites) already goes through `EmailService`; only the
transport changes.

### Switching it on (owner)

1. In the Resend dashboard create an API key with **sending access only**.
2. Add to `~/minishift-deploy/.env.prod` on the Pi (mode 600, never commit):

   ```
   EMAIL_TRANSPORT=resend
   RESEND_API_KEY=<the key>
   EMAIL_FROM=Minishift <minishift@campsitestudios.net>
   # EMAIL_REPLY_TO=<an inbox that is read>   (optional)
   ```

   `docker-compose.prod.yml` passes all four through to the backend, and
   `loadRequiredEnv` refuses to boot if `resend` is named without its key and
   sender.

3. Restart the backend (`$C up -d backend`; no rebuild) and watch
   `docker logs --since 5m minishift-backend` for a boot without an
   `EMAIL_TRANSPORT` error.
4. Send one real message: request a password reset for your own account and
   check it arrives with the link working. A refusal logs `email send failed`
   with the HTTP status and Resend's error name (`validation_error`,
   `missing_api_key`); the recipient address is never logged.

While `EMAIL_TRANSPORT=log` (production today) the app keeps telling owners
that email is off where it offers to send one (invite codes are shown to be
shared by hand; a reset request is accepted but nothing is sent).

## 10. HR document storage: Cloudflare R2

Decided 8 October 2026 (#86). Documents move to a Cloudflare R2 bucket through
the existing S3 adapter (`server/src/services/storage.service.ts`,
`STORAGE_DRIVER=s3`). R2 charges no egress and sits in the same Cloudflare
account as the tunnel and the marketing site. **Not done yet:** the
unattended Cloudflare API token used by agents has no R2 permission, so the
bucket does not exist. Production keeps `STORAGE_DRIVER=local` with the Pi
overlay's `documents` volume at `/app/storage` until the steps below are done.

### Creating the bucket and token (owner)

1. Cloudflare dashboard, R2, **Create bucket**: name `minishift-documents`,
   location hint **Oceania (OC)** so the data stays near the Pi and the
   Privacy Policy's hosting statement (decision 10, Australia) holds. Leave it
   private: no public access and no custom domain.
2. R2, **Manage R2 API tokens**, create a token with **Object Read & Write**
   on that bucket only. Note the access key id, the secret and the S3
   endpoint `https://<account id>.r2.cloudflarestorage.com`.
3. Add to `~/minishift-deploy/.env.prod`:

   ```
   STORAGE_DRIVER=s3
   STORAGE_S3_BUCKET=minishift-documents
   STORAGE_S3_REGION=auto
   STORAGE_S3_ENDPOINT=https://<account id>.r2.cloudflarestorage.com
   AWS_ACCESS_KEY_ID=<access key id>
   AWS_SECRET_ACCESS_KEY=<secret>
   ```

   `STORAGE_S3_FORCE_PATH_STYLE` can stay `false`; set it to `true` only if
   the client reports a bucket-name DNS error.

4. Copy what is already on the volume before switching: with the backend
   stopped, copy the `minishift_documents` volume to a folder on the Pi
   (`docker run --rm -v minishift_documents:/data:ro -v ~/minishift-deploy/documents-copy:/out alpine cp -a /data/. /out/`),
   then upload that tree to the bucket with `rclone copy` keeping the same
   keys: the adapter stores each file under its database key, so the paths
   must match exactly. Keep the volume until a download of an old document
   from R2 has been checked.
5. Restart the backend and upload, download and delete one test document in
   the HR module. Then cover the bucket in the backup notes: R2 is not in
   `pi-backup.timer`, so either turn on R2 object versioning or add a nightly
   `rclone sync` of the bucket into the Pi's restic repository.

## References

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — full system architecture
- [`ROADMAP.md`](../ROADMAP.md) M1
- [`.env.example`](../.env.example) — all env vars
- Issues: #8
