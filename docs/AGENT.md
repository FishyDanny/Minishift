# Minishift — Desktop Agent (#31)

> The Minishift desktop agent: a Tauri/Electron app that captures active-window titles, URLs, and periodic screenshots during consented, on-shift periods. Uploads encrypted data to the Monitor ingest API.
> **Status:** Scaffold only. Legally blocked until Privacy Act / Surveillance Devices Act sign-off. See [`ROADMAP.md`](../ROADMAP.md) M4.

---

## Architecture

```
┌──────────────────────────────────────────────────────┐
│  Desktop Agent (Tauri / Electron)                      │
│                                                        │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────┐ │
│  │ Consent flow │  │ Screen       │  │ Activity     │ │
│  │ (first-run)  │  │ capture      │  │ tracker      │ │
│  │              │  │ (periodic)   │  │ (polling)    │ │
│  └──────┬───────┘  └──────┬───────┘  └──────┬──────┘ │
│         │                 │                  │         │
│         └─────────┬───────┴──────────────────┘         │
│                   │                                     │
│          ┌────────┴────────┐                           │
│          │  Encrypted       │                           │
│          │  upload queue    │                           │
│          └────────┬────────┘                           │
│                   │                                     │
└───────────────────┼─────────────────────────────────────┘
                    │
                    ▼
     ┌──────────────────────────┐
     │  Minishift Server         │
     │  POST /api/monitor/ingest │
     │  (agent-token auth'd)     │
     └──────────────────────────┘
```

---

## 1. Technology Choice

### Recommendation: Tauri v2

| Criterion      | Tauri                             | Electron                       |
| -------------- | --------------------------------- | ------------------------------ |
| Bundle size    | ~5 MB                             | ~150 MB                        |
| Memory (idle)  | ~20 MB                            | ~100 MB                        |
| Language       | Rust (backend) + React (frontend) | JS/TS                          |
| Auto-update    | Built-in                          | electron-updater               |
| System tray    | Built-in                          | electron-tray                  |
| Screenshot API | Via Rust `screenshots` crate      | `desktopCapturer`              |
| Active window  | Via Rust `active-win-pos-rs`      | `powerMonitor` + native module |

**Tauri** is the right choice for a lightweight, always-running agent that employees won't resent. The Rust backend gives direct OS access for screenshots and active-window polling without the overhead of a Chromium instance.

---

## 2. Repository Structure

```
minishift-agent/           # Separate repo (issue #31)
├── src-tauri/             # Tauri Rust backend
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   └── src/
│       ├── main.rs        # Tauri entry point
│       ├── capture.rs     # Screenshot + active-window capture
│       ├── upload.rs      # Encrypted upload queue
│       ├── consent.rs     # First-run consent flow
│       └── tray.rs        # System tray icon + menu
├── src/                   # React frontend
│   ├── App.tsx            # Main app (consent screen or status)
│   ├── main.tsx
│   ├── ConsentScreen.tsx  # First-run: explain + consent
│   ├── StatusTray.tsx     # System tray popup: status + controls
│   └── index.css
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 3. Core Flows

### First-run consent

1. Employee downloads + installs the agent.
2. Agent opens → shows consent screen: what we capture, when, who sees it, how to revoke.
3. Employee enters their Minishift credentials (or an agent pairing code from the web app).
4. Agent calls `POST /api/monitor/consent` with the employee's session and `policy_version`, `agent_id`. The server takes the profile and company from the session and refuses a body that names anyone else (401 without a session, 403 for another profile).
5. Server returns an agent token (JWT, 90-day expiry).
6. Agent stores the token in the OS keychain (not plaintext).

### Capture loop (on-shift only)

1. Agent polls `GET /api/monitor/active-shift` every 60 seconds.
2. If no active shift → idle (no capture).
3. If active shift:
   - Every 5 seconds: capture active window title + URL.
   - Every 5 minutes: capture a screenshot (scaled, compressed).
   - Batch events and upload every 30 seconds via `POST /api/monitor/ingest/events`.
   - Upload screenshots individually via `POST /api/monitor/ingest/screenshot`.

### Token rotation

- Agent checks token expiry on startup.
- If < 7 days remaining, calls `POST /api/monitor/agent/token` to rotate.
- If token is rejected (403 — consent revoked), agent stops capture and shows "Consent revoked" status.

### Revocation

- Employee revokes consent from the web app (`/monitor/me` → revoke).
- Next agent API call returns 403.
- Agent stops all capture, clears stored token, shows "Monitoring disabled" in tray.

---

## 4. Existing Packages

The monorepo already contains two packages that form the foundation:

### `packages/agent-sdk/`

A TypeScript SDK for the agent → server communication. Provides typed clients for:

- `POST /api/monitor/consent` — bootstrap consent + get token
- `GET /api/monitor/active-shift` — check if on-shift
- `POST /api/monitor/agent/token` — rotate token
- `POST /api/monitor/ingest/events` — upload activity events
- `POST /api/monitor/ingest/screenshot` — upload screenshot metadata
- `POST /api/monitor/ingest/flag` — report a flagged site

### `packages/mcp-server/`

An MCP (Model Context Protocol) server that exposes monitor data to AI assistants. This is the "headless site used for AI agents" — it lets an AI agent query monitor data, check consent status, and manage blocklists via the MCP protocol.

---

## 5. Legal Blockers

The desktop agent is **legally blocked** and must not ship live capture until:

1. **Privacy Act 1988 (Cth)** — employee surveillance must be:
   - Consented (opt-in, not coerced)
   - Necessary (proportionate to the business need)
   - Transparent (employee can see what's captured, export it, delete it)
   - Notified (Fair Work Act requirement to consult before introducing surveillance)

2. **Surveillance Devices Act (state)** — each state has its own act:
   - NSW: Surveillance Devices Act 2007
   - VIC: Surveillance Devices Act 1999
   - QLD: Invasion of Privacy Act 1971
   - WA: Surveillance Devices Act 1998
   - SA: Surveillance Devices Act 2016
   - TAS: Listening Devices Act 1991

   These generally require consent for optical surveillance (screenshots) and listening devices (audio — which Minishift does NOT capture).

3. **Workplace Surveillance Act 2005 (NSW)** — specific to NSW employers; requires 14 days' written notice before surveillance starts.

### What CAN ship without legal sign-off

- The consent model (backend) — ✅ built
- The agent token auth — ✅ built
- The ingest endpoints — ✅ built
- The manager dashboard — ✅ built
- The employee self-view + export + delete — ✅ built
- The blocklist + flagging — ✅ built
- The retention + purge — ✅ built
- The agent SDK (`packages/agent-sdk`) — ✅ scaffolded
- The MCP server (`packages/mcp-server`) — ✅ scaffolded

### What needs legal sign-off before shipping

- The Tauri desktop agent (this issue) — 🚫 blocked
- Any live screenshot capture — 🚫 blocked
- Any live active-window/URL tracking — 🚫 blocked

---

## 6. Next Steps (post-legal-sign-off)

1. Scaffold the Tauri app (`npm create tauri-app@latest`).
2. Implement the Rust capture backend (`capture.rs`, `upload.rs`).
3. Build the React consent + status UI.
4. Integrate `packages/agent-sdk` for typed API calls.
5. Add encrypted local storage for the upload queue (SQLite via Tauri).
6. Add auto-update (Tauri updater).
7. Code-sign for Windows + macOS.
8. Distribute via the Minishift website (download page).

---

## References

- [`ROADMAP.md`](../ROADMAP.md) M4
- [`MONITOR_MODULE.md`](./MONITOR_MODULE.md) — full monitor module spec
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — system architecture
- `packages/agent-sdk/` — TypeScript agent SDK
- `packages/mcp-server/` — MCP server for AI agent access
- Issue: #31
