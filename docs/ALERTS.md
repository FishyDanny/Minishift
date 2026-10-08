# Minishift alerts (draft)

> **Status: draft, 4 October 2026.** These definitions are ready to be loaded
> into whichever monitoring service the owner picks. No service has been
> chosen, no account exists, and nothing here is live. Source:
> [`HARDENING.md`](./HARDENING.md) §4.

There are three alerts:

- the backend is not ready (`/readyz`)
- the server error rate
- Stripe webhook failures

Each is written provider-neutral first, then as an example for one log
backend (Grafana Loki's LogQL), because the request logs are where two of
the three signals live.

## What the app already emits

| Signal         | Where                                                      | Shape                                                                                                                                                                                                                                                                                          |
| -------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Readiness      | `GET /readyz` on the backend (`server/src/app.ts`)         | 200 `{"status":"ready","postgres":"reachable","redis":"reachable"}` when Postgres and Redis both answer. Otherwise 503 `{"status":"not ready", ...}`. Inside the general rate limit (600 a minute per address), which a once-a-minute check does not come near                                 |
| Liveness       | `GET /health`                                              | 200 whenever the process is up. It checks no dependency, so it is not an alert signal on its own                                                                                                                                                                                               |
| Request log    | Backend stdout (`docker logs minishift-backend` on the Pi) | One JSON line per request from pino-http: `level` (`info`, `warn` for 4xx, `error` for 5xx), `service: "minishift-backend"`, `req.method`, `req.url`, `res.statusCode`, `responseTime`, `msg` (`request completed` or `request errored`). `/health` and `/readyz` are not logged               |
| Stripe webhook | `POST /api/billing/webhook`                                | 200 when the event was applied. 400 when the signature is missing or wrong. 500 when applying failed (Stripe retries; handlers are idempotent). 501 while billing is off. Failures also print a plain-text line, `Stripe webhook signature error: ...` or `Stripe webhook handling error: ...` |
| Stripe's own   | Stripe Dashboard, Developers, Webhooks                     | Stripe emails the account owner when deliveries to an endpoint keep failing, and disables the endpoint after several days of failures                                                                                                                                                          |

## First: the uptime check probably cannot reach `/readyz` today

The browser reaches the API under `/api/` on the site's own origin. On
Vercel that is the rewrite in `vercel.json`; on the Pi it is the overlay,
`~/minishift-deploy/`, which is not in this repo and was not inspected.
Two things follow from the code in this repo:

- **`/api/readyz` does not exist.** The backend mounts readiness at
  `/readyz` only, so the proxied path is a JSON 404 (checked locally).
- **A bare `/readyz` falls to the SPA.** `client/nginx.conf`'s SPA fallback
  serves `index.html` with a 200 (checked on the local production build in
  MS-8: 200 `text/html`). Unless the Pi overlay routes `/readyz` to the
  backend, an uptime check on `https://minishift.campsitestudios.net/readyz`
  would never fail. A single request shows which case applies: JSON with
  `"status"` means the overlay routes it, HTML means it does not.

Pick one of these before setting up Alert 1 (owner decision):

1. **Add `/api/readyz`** next to `/readyz` in `server/src/app.ts`, and add it
   to `HEALTH_PATHS` in `logging.middleware.ts` so it is not logged. It
   becomes public. Before that, consider dropping `detail` from the 503 body
   in production, because it carries the raw driver error, such as an
   internal address.
2. **Give the backend's `/readyz` its own tunnel hostname** with a
   `cloudflared` ingress rule in the Pi overlay. Optionally put it behind
   Cloudflare Access with a service token that the monitor sends.
3. **Push from the Pi.** A cron job runs
   `curl -fsS http://127.0.0.1:3080/readyz | grep -q '"status":"ready"'` and,
   on success, pings a heartbeat URL (a dead man's switch). This also fires
   when the Pi or its network is down, which a check from the Pi to itself
   cannot catch.

Whichever you pick, the check must match the body (`"status":"ready"`), not
only the status code. That way a fallback page can never pass it.

## Alert 1: backend not ready

```yaml
id: minishift-backend-not-ready
severity: critical # page the owner
signal: http
check:
  # Replace with whichever of the three options above is chosen.
  url: https://<backend-health-host>/readyz
  method: GET
  interval: 60s
  timeout: 10s
  locations: 2 # at least two regions, so one bad probe does not page
  expect:
    status: 200
    body_contains: '"status":"ready"'
fire_when: 3 consecutive failures (about 3 minutes)
resolve_when: 2 consecutive successes
message: >
  Minishift backend is not ready: Postgres or Redis is unreachable, or the
  backend is down. Sign-in and every authenticated page fail while this lasts.
runbook:
  - 'ssh to the Pi; docker ps: are minishift-backend, -postgres and -redis up and healthy?'
  - 'docker logs --since 15m minishift-backend: look for the readiness 503 detail and boot errors'
  - 'docker logs --since 15m minishift-postgres / minishift-redis: disk full, OOM, restart loop'
  - 'df -h on the Pi: a full disk stops Postgres first'
```

**Heartbeat variant (option 3):** the monitor expects one ping every 5
minutes, with a 5-minute grace period. It fires when a ping is missed and
resolves on the next one.

## Alert 2: server error rate

```yaml
id: minishift-5xx-rate
severity: high
signal: logs # backend request log, JSON lines
source:
  container: minishift-backend
  filter: has field res.statusCode # request lines only
window: 10m
evaluate_every: 1m
fire_when:
  # Early access is low traffic, so a ratio on its own is noisy. Both must hold.
  - count(res.statusCode >= 500) >= 5
  - count(res.statusCode >= 500) / count(all requests) >= 0.05
resolve_when: the condition is false for 10m
message: >
  Minishift is returning server errors: {{count}} 5xx in the last 10 minutes
  ({{ratio}} of requests). Users see "Something went wrong" with a request id.
runbook:
  - 'Group the error lines by req.url to find the failing route'
  - 'Each line has req.id; the same id is in the X-Request-Id response header a user can quote'
  - 'If every route fails, check Alert 1 first: a database outage shows up here too'
```

Loki example. This assumes the log shipper labels the stream with the
container name; adjust the selector to the labels yours sets. The `json`
stage flattens `res.statusCode` to `res_statusCode`.

```logql
# 5xx in the window
sum(count_over_time({container="minishift-backend"} | json | res_statusCode >= 500 [10m]))

# ratio: alert when both this is >= 0.05 and the count above is >= 5
sum(count_over_time({container="minishift-backend"} | json | res_statusCode >= 500 [10m]))
/
sum(count_over_time({container="minishift-backend"} | json | res_statusCode > 0 [10m]))
```

## Alert 3: Stripe webhook failures

**Dormant while billing is off.** No Stripe keys are set in production, the
route answers 501, and Stripe has no endpoint to call. Load it when Stripe
live mode is switched on (#76), and remove the 501 exclusion if it gets in
the way.

```yaml
id: minishift-stripe-webhook-failing
severity: high
signal: logs
source:
  container: minishift-backend
  filter: req.method == "POST" and req.url matches "^/(api/)?billing/webhook"
window: 15m
evaluate_every: 1m
fire_when:
  any:
    # A bad signature means every event will fail, usually a webhook secret
    # that no longer matches the Stripe endpoint after a rotation.
    - count(res.statusCode == 400) >= 1
    # Applying failed. Stripe retries, but repeated 500s mean subscriptions
    # in the database are drifting from Stripe.
    - count(res.statusCode >= 500) >= 3
resolve_when: no matching failure for 30m
message: >
  Stripe webhooks are failing ({{count}} in 15 minutes, last status
  {{status}}). Plan changes, renewals and cancellations are not reaching the
  database until this is fixed.
runbook:
  - "400: compare STRIPE_WEBHOOK_SECRET in .env.prod with the endpoint's signing secret in the Stripe Dashboard"
  - "500: docker logs minishift-backend | grep 'Stripe webhook handling error'"
  - 'After a fix, resend the failed events from the Stripe Dashboard; the handlers are idempotent'
also:
  - "Turn on Stripe's own failing-endpoint emails for the live endpoint (Dashboard, Developers, Webhooks). They need no setup here and also cover our endpoint being unreachable, which these logs cannot see."
```

```logql
sum by (status) (
  count_over_time(
    {container="minishift-backend"} | json
      | req_method = "POST"
      | req_url =~ "^/(api/)?billing/webhook.*"
      | res_statusCode != 200
      | label_format status="{{.res_statusCode}}" [15m]
  )
)
```

## Where to send them

| Severity | Route                                    | Repeats                     |
| -------- | ---------------------------------------- | --------------------------- |
| critical | push notification and email to the owner | every 30 min until resolved |
| high     | email to the owner                       | once, and on resolve        |

## Choosing a service (nothing created)

Notes for the owner's pick. None of these has been signed up for.

- **Uptime (Alert 1):** any HTTP monitor that can match a keyword in the
  body, such as UptimeRobot, Better Stack Uptime or Uptime Kuma. For option
  3, any heartbeat service, such as Healthchecks.io or Better Stack
  heartbeats. A self-hosted monitor on the Pi cannot report the Pi being
  down.
- **Logs (Alerts 2 and 3):** the Pi only writes to Docker's log files today,
  so a shipper is needed first: Vector, Grafana Alloy or a Docker logging
  driver, sending to Grafana Cloud Loki, Better Stack Logs or Axiom. Each of
  those can express the two log rules above. Keep `LOG_LEVEL=info` so the
  request lines are kept, and check the provider's retention against the
  Privacy Policy draft: request lines carry the client's IP address.
