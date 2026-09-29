# Monitor Module — Spec

> Minishift-native equivalent of an ActivTrak-style activity & compliance monitor (screenshots, URL/active-window tracking, inappropriate-site flagging) for remote employees.
> Clean-room implementation — no code, schemas, or proprietary rules copied from any employer-internal system.

## ⚠️ Compliance is blocking

Employee screenshot + URL monitoring is regulated in Australia:

- **Privacy Act 1988** — collection of personal data must be fair, with notice, for a legitimate purpose.
- **State Surveillance Devices Acts** (NSW, Vic, etc.) — optical/computer surveillance of employees has notification and (in some cases) consent requirements.
- **Fair Work** considerations — monitoring arrangements should be transparent.

**Consent, notification, and data retention must ship before any capture.** This is tracked as a first-class, blocking issue in Milestone 4. The desktop agent must not capture until an employee has agreed, and must clearly show what is collected.

## Goals

- Give managers of remote/work-from-home staff visibility into activity during scheduled shifts only.
- Flag company-defined inappropriate sites.
- Pair with the existing `services/timecard.service.ts` so activity is correlated to shifts — not 24/7 surveillance.
- Premium tier / Pro add-on.

## Data model — `db/migrations/004_monitor.sql` (planned)

All `company_id`-scoped:

- `monitor_consents` — `profile_id`, `company_id`, `consented_at`, `policy_version`, `agent_id`, `revoked_at`.
- `blocklists` — `company_id`, `pattern` (URL/glob), `category`, `severity`, `created_by`.
- `activity_events` — `id`, `profile_id`, `company_id`, `shift_id?`, `ts`, `active_window_title`, `active_url`, `duration_ms`, `idle_ms`. Retention-shortened (e.g. 90 days).
- `flagged_sites` — `id`, `profile_id`, `company_id`, `activity_event_id`, `blocklist_id`, `ts`, `severity`.
- `screenshots` — `id`, `profile_id`, `company_id`, `activity_event_id`, `storage_path`, `ts`, `retention_until`. Storage layer TBD (planned; candidate: local FS / S3 / a hosted object store); auto-purged at `retention_until`.
- `productivity_scores` — `profile_id`, `company_id`, `shift_id`, `active_ms`, `idle_ms`, `flagged_count`, `score`.

## Desktop agent — new repo `minishift-agent`

Electron or Tauri (Tauri preferred — smaller, Rust core, less overhead).

- First-run **consent flow**: shows exactly what's collected, requires explicit agree, records `monitor_consents` row.
- Captures: periodic screenshots (configurable interval), active-window title + URL, idle detection.
- **Shift-aware:** only captures during the employee's scheduled shift (queries backend for active shift) — default off-shift = no capture. This is the key fairness + compliance lever.
- Blocklist sync from backend; flags matched URLs locally before upload.
- Encrypted upload to backend ingest endpoints using an agent token (not the user's session).
- Employee can open the agent UI to see what's been collected and pause within policy limits.

## Backend — `server/src/`

- `services/monitor-auth.service.ts` — agent token issuance + rotation tied to a consented profile.
- `services/monitor-ingest.service.ts` — receive activity events / screenshots / flags; auth'd by agent token; rate-limited.
- `services/blocklist.service.ts` — CRUD + matching.
- `services/monitor-dashboard.service.ts` — activity timeline, flagged-site feed, productivity scores, screenshot gallery (time-boxed).
- `services/retention.service.ts` — scheduled purge of expired `activity_events` / `screenshots`; employee data export + deletion.
- `routes/monitor.routes.ts` — manager/dashboard routes under `requireAuth` + Pro/Premium + manager role; agent ingest routes under agent-token auth only, no session.

## API surface

Two distinct auth domains on the same router:

**A. Manager / dashboard routes** — `requireAuth` + `requireActiveSubscription` (Premium / Pro add-on) + `requireRole(manager, admin)`. Company-scoped; only consented profiles are visible.

| Method   | Endpoint                       | Description                                                                                        |
| -------- | ------------------------------ | -------------------------------------------------------------------------------------------------- |
| `GET`    | `/monitor/dashboard`           | Per-consented-employee activity timeline, flagged sites, screenshots, productivity — shift-bounded |
| `GET`    | `/monitor/activity/:profileId` | Activity events for a shift (`?shift_id=`)                                                         |
| `GET`    | `/monitor/productivity`        | Productivity scores across team / shift                                                            |
| `GET`    | `/monitor/consent-roster`      | Who has/hasn't consented; retention settings                                                       |
| `GET`    | `/monitor/blocklist`           | List company blocklist patterns                                                                    |
| `POST`   | `/monitor/blocklist`           | Add blocklist pattern (admin)                                                                      |
| `PATCH`  | `/monitor/blocklist/:id`       | Update pattern (admin)                                                                             |
| `DELETE` | `/monitor/blocklist/:id`       | Remove pattern (admin)                                                                             |
| `GET`    | `/monitor/self`                | Employee self-view of own captured data + consent status                                           |
| `POST`   | `/monitor/consent/revoke`      | Employee revokes consent (if company policy allows)                                                |
| `GET`    | `/monitor/export`              | Employee data export (own captured data, zip)                                                      |
| `POST`   | `/monitor/delete`              | Employee data deletion (right of erasure)                                                          |

**B. Agent routes** — **agent-token auth only, no session**, rate-limited, consent-gated. Non-consented / wrong-agent / revoked → 401/403; off-shift upload → 409.

| Method | Endpoint                     | Description                                                                                                                                                                                                                           |
| ------ | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST` | `/monitor/consent`           | First-run consent. The exception to this table: it needs the employee's own session (not an API key), takes the profile and company from that session, and passes the Premium gate. Writes `monitor_consents`, returns an agent token |
| `GET`  | `/monitor/active-shift`      | Return current shift window or "off-shift" (drives shift-aware capture)                                                                                                                                                               |
| `POST` | `/monitor/agent/token`       | Rotate agent token (consent-gated)                                                                                                                                                                                                    |
| `POST` | `/monitor/ingest/events`     | Activity events (active window, URL, duration, idle)                                                                                                                                                                                  |
| `POST` | `/monitor/ingest/screenshot` | Screenshot upload (storage layer TBD — planned), `retention_until` set                                                                                                                                                                |
| `POST` | `/monitor/ingest/flag`       | Flagged site (blocklist match)                                                                                                                                                                                                        |

### Gating rules

- No capture before a `monitor_consents` row exists (blocking — issue #25).
- Off-shift capture refused: agent refuses locally; ingest returns **409 Conflict**.
- Ingest rate-limited; violations → **429**.
- Agent tokens hashed at rest; rotation tied to consent revocation.

## Frontend — `client/src/pages/Monitor/`

- `MonitorDashboard.tsx` — activity timeline, flagged sites, productivity scores, screenshots (per shift).
- `BlocklistManager.tsx` — manage inappropriate-site patterns + categories.
- `ConsentRoster.tsx` — admin view of who has/hasn't consented; retention settings.
- `EmployeeMonitorView.tsx` — employee can see their own captured data + consent status (transparency requirement).

## Integration points

- **Timecard/shifts** (`services/timecard.service.ts`, `services/shift.service.ts`) — drives shift-aware capture windows and productivity scoring.
- **HR module (M3)** — `violation.service.ts` consumes `flagged_sites` + consent-breach events.
- **Storage layer (TBD, planned)** — screenshots (candidate: local FS / S3 / a hosted object store), lifecycle purge.

## Acceptance criteria

- Agent does not capture before consent row exists; consent flow clearly lists data collected.
- Capture is bounded to scheduled shift windows by default; off-shift = idle, no screenshots.
- Manager dashboard shows activity + flagged sites + screenshots only for consented staff during shifts.
- Data retention purge runs on schedule; employee can request export + deletion of their data.
- Ingest endpoints reject unauthenticated/non-consented agents (401/403) and are rate-limited.
- Jest tests for ingest/flagging/consent gating; Cypress e2e for consent → capture → dashboard flow (with agent mocked).

## Out of scope (v1)

- Keystroke logging, content scanning of screenshots (OCR), webcam capture — explicitly excluded; high legal risk, low ROI for the target market.
- 24/7 off-shift monitoring — excluded by design.
