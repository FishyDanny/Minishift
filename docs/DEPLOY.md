# Minishift — Deploy Configuration (#8)

> How Minishift is deployed: Docker images to GHCR, the product app, the marketing site, the Python scheduler, and Stripe webhooks.
> Audience: engineering. This is the deploy runbook for M1 → production.

---

## Architecture

```
                    ┌──────────────────┐
                    │   Vercel (app)   │  ← CRA client + Express server (serverless functions)
                    │  minishift.app   │
                    └────────┬─────────┘
                             │
                    ┌────────┴─────────┐
                    │  Vercel (site)   │  ← Vite marketing landing page
                    │  minishift.app   │    (separate Vercel project, same domain or subdomain)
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

| Image                 | Dockerfile                                             | Purpose                                      |
| --------------------- | ------------------------------------------------------ | -------------------------------------------- |
| `minishift-server`    | `server/Dockerfile`                                    | Express API server                           |
| `minishift-client`    | `client/Dockerfile`                                    | CRA static build (served by nginx or Vercel) |
| `minishift-scheduler` | `server/microservices/python-autoscheduler/Dockerfile` | Python OR-Tools scheduler                    |

### Local dev

```bash
docker-compose up -d  # Postgres + Redis + server + client + scheduler
```

---

## 2. Vercel — Product App

The CRA client + Express server can deploy to Vercel as a single project using serverless functions.

### Setup

1. **Vercel project:** Import the repo, set root directory to `/`.
2. **Framework:** "Other" (or use `vercel.json` in root).
3. **Build command:** `cd client && npm run build`
4. **Output directory:** `client/build`
5. **Serverless functions:** `server/api/` → Vercel serverless functions (or use `vercel.json` rewrites).

### `vercel.json` (root)

```json
{
  "buildCommand": "cd client && npm install && npm run build",
  "outputDirectory": "client/build",
  "rewrites": [{ "source": "/api/(.*)", "destination": "/api/$1" }],
  "functions": {
    "api/**/*.ts": {
      "runtime": "nodejs20.x"
    }
  }
}
```

### Environment variables (Vercel dashboard)

```
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
JWT_SECRET=...
PORT=3080
NODE_ENV=production
CORS_ORIGIN=https://minishift.app
SCHEDULER_URL=https://scheduler.railway.app
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_SMALL_PRICE_ID=price_...
STRIPE_PRO_PRICE_ID=price_...
STRIPE_PREMIUM_PRICE_ID=price_...
APP_URL=https://minishift.app
REACT_APP_BACKEND_URL=https://minishift.app
REACT_APP_STRIPE_SMALL_PRICE_ID=price_...
REACT_APP_STRIPE_PRO_PRICE_ID=price_...
REACT_APP_STRIPE_PREMIUM_PRICE_ID=price_...
```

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

- **Retention purge:** `POST /api/monitor/retention/purge` with `CRON_SECRET` header — daily at 3am AEST.
- **Trial expiry emails:** `POST /api/billing/trial-expiry-check` with `CRON_SECRET` — daily at 9am AEST.

---

## 5. Stripe Webhook

### Setup

1. In Stripe Dashboard → Developers → Webhooks → Add endpoint.
2. **URL:** `https://minishift.app/api/billing/webhook`
3. **Events to listen for:**
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
4. **Version:** Latest API version.

### Local testing

```bash
stripe listen --forward-to localhost:3080/api/billing/webhook
```

This prints a `whsec_...` key — use it as `STRIPE_WEBHOOK_SECRET` in local `.env`.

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

- [ ] All env vars set in Vercel (app + site) and Railway
- [ ] Stripe webhook endpoint configured + tested
- [ ] Stripe products/prices created in live mode (#1)
- [ ] `STRIPE_SECRET_KEY` is a live key (not test mode)
- [ ] `JWT_SECRET` is a strong random string (not the dev default)
- [ ] `CORS_ORIGIN` set to the production domain
- [ ] Database migrations run (`db/migrations/002–005`)
- [ ] `npm test` green (287 tests)
- [ ] Landing site builds and renders correctly
- [ ] Trial signup flow works end-to-end
- [ ] Stripe checkout → webhook → subscription active flow works
- [ ] DNS configured (if using custom domain)

---

## 8. Post-deploy Verification

1. Visit the landing site → CTA links to app signup.
2. Sign up → trial banner shows "14 days remaining."
3. Create a roster → publish → no errors.
4. Go to `/billing` → shows trial status.
5. Trigger a Stripe checkout (test mode first, then live) → subscription activates.
6. `GET /api/monitor/health` → 200 (if monitor module is deployed).
7. Check Vercel/Railway logs for errors.

---

## References

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — full system architecture
- [`ROADMAP.md`](../ROADMAP.md) M1
- [`.env.example`](../.env.example) — all env vars
- Issues: #8
