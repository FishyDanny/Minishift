# Dependency plan

Written 4 October 2026 (brief MS-12). It covers the dependabot backlog: what was merged, what was closed, and a plan for each major upgrade that is still open. Nothing in here has been deployed.

## Where things stand

**Merged into `main` (minor and patch only, rebuilt on current `main` with npm 10):**

| Group               | What changed                                                                                                                                                                                                                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| server (#130)       | (lockfile only) axios 1.20.0 (clears the high advisory that failed CI), express-rate-limit 8.7, pg 8.23, @types/pg 8.23, jest 30.5, supertest 7.3, ts-jest 29.4.14, typescript-eslint 8.71                                                                                                                   |
| client (#121)       | axios 1.20.0, react and react-dom 19.3, @types/react and @types/react-dom 19.3, @testing-library/dom 10.4.2, @testing-library/react 16.3.3, prettier 3.9.9                                                                                                                                                   |
| root (#92)          | express 5.2, react 19.3, jest 30.5, prettier 3.9.9 (reformats six union types), supertest 7.3, ts-jest 29.4.14, typescript-eslint 8.71, eslint-plugin-prettier 5.5.6, @testing-library/cypress 10.1.3, babel-plugin-module-resolver 5.0.3. **Not** @types/supertest 7, which is a major hidden in the group. |
| scheduler pip (#46) | fastapi 0.141.1, uvicorn 0.54, ortools 9.15, python-dotenv 1.2.3, pydantic 2.13.5. tzdata stays. black, isort, flake8 and all 73 scheduler tests pass on Python 3.11, and `/health` and `/api/scheduler/generate-schedule` answer correctly.                                                                 |

Dependabot closed #121 and #130 itself once `main` had those versions. The #92 and #46 branches were deleted, which closed them. Dependabot will open fresh PRs for anything newer.

**MS-7 (Vite) is PR #133**, open for review. Once it merges, close #68 (user-event), #101 (web-vitals) and #106 (client ESLint 8): those packages leave the client. Close #104 as well, because the client moves to TypeScript 5.9, and TypeScript 7 stays blocked as described below.

**Why the dependabot PRs kept failing.** CI and the Docker builds run Node 20, whose npm 10 refuses lockfiles written by npm 11. Dependabot writes them with npm 11, so `npm ci` stops with `Missing: yaml@2.9.1 from lock file` before any test runs (seen on #121). Every lockfile in this repo is now written with `npx npm@10`. Until the Node move below, a dependabot npm PR's red CI says nothing about the update itself; rebuild it locally with npm 10 instead.

**Still open:** the majors below. Each one keeps its dependabot PR open as the tracking item.

## Order

1. **Node 24 LTS** for CI and the images. Node 20 reached end of life in April 2026, and three of the majors below need a newer Node or npm.
2. **react-router 7.** It is the only major that fixes an advisory in what ships.
3. **TypeScript 6** in server, and TypeScript 5.9 in client with the Vite move (MS-7).
4. **Stripe 22**, before payments go live.
5. **ioredis 6**, **MUI 9**, **Cypress 15**, then the small ones.
6. **ESLint 10** and **TypeScript 7** last. Both are blocked upstream today.

## Majors on the brief

### react-router-dom 6.30 to 7 (#108)

- **Why:** `npm audit --omit=dev` in client reports two moderate advisories for react-router below 7.18:
  - an open redirect through a backslash in `<Link>` and `useNavigate`
  - constructor injection in SSR hydration, which doesn't apply because we don't server-render

  This is the only open major that fixes something users download.

- **Fit:** v7 needs React 18 or newer (we are on 19.3) and Node 20 or newer. The client already uses the data router: `createBrowserRouter` in `client/src/router.tsx:59`.
- **Steps:**
  1. On v6.30, turn on the v7 future flags in `createBrowserRouter`: `v7_relativeSplatPath`, `v7_startTransition`, `v7_fetcherPersist`, `v7_normalizeFormMethod`, `v7_partialHydration` and `v7_skipActionErrorRevalidation`. Fix the console warnings, then run the client tests and Cypress.
  2. Move to `react-router` 7. The `react-router-dom` package is now a re-export, so the 37 files that import from it can switch in one sed.
  3. Check the relative links inside splat routes and every `useNavigate` call that builds a path from user input.
- **Verify:** client tests, Cypress auth and admin specs, and a click through every route in the router.
- **Effort:** half a day. **Risk:** low with the future flags first.

### @mui/material and @mui/icons-material 7.3 to 9.2 (#60, #64)

- **What changed:** Material UI skipped 8. Version 9 is mostly removals of APIs that 7 deprecated:
  - the `*Props` and `inputProps`/`inputRef` props on inputs, Checkbox, Radio and Switch
  - deprecated CSS classes on most components
  - Grid system props
  - `disableEscapeKeyDown` on Dialog and Modal
  - Backdrop's default `aria-hidden`

  Slider now uses pointer events.

- **Our exposure** (counted 4 October 2026 in `client/src`):
  - `inputProps`: 12 uses in 9 files
  - `InputLabelProps`: 12 uses in 3 files
  - `InputProps`: 2 uses
  - `PaperProps`: 2 uses
  - `inputRef`: 5 uses in 2 files
  - no Grid system props, `components=` or `componentsProps`
- **Steps:**
  1. While still on v7, run `npx @mui/codemod@latest deprecations/all client/src` and commit that on its own.
  2. Bump both packages together. They must stay on the same major.
  3. Check every Dialog that relies on Escape to close or not close.
  4. Check the theme's `components` overrides in `client/src/theme/` against the removed classes.
- **Verify:** client tests, a visual pass of the forms (sign-in, roster, HR documents), and an axe run (MS-R2 already asks for one).
- **Effort:** half a day to a day. **Risk:** medium. A removed prop compiles to nothing, so look at the pages; don't rely on tests alone.
- **Note:** do this before the redesign (MS-R2) or as its first step, so the redesign isn't built on deprecated props.

### TypeScript: client 4.9 to 7 (#104), server 5.9 to 6 (#95)

- **Blocked for 7:**
  - typescript-eslint 8.71 (the latest) accepts `typescript >=4.8.4 <6.1.0`
  - ts-jest 29.4 accepts `<7`

  TypeScript 7 is the Go-native compiler. Lint and the server tests depend on the JavaScript API that those two packages use.

- **Steps:**
  1. **Client to 5.9 inside the Vite move (MS-7).** CRA pinned TypeScript 4. Vite doesn't. The tsconfig moves to `moduleResolution: "bundler"` and a modern target at the same time.
  2. **Server to 6.0 (#95).** TypeScript 6 deprecates what 7 removes: `moduleResolution: node` (node10), `target: es5`, `baseUrl` without `paths`, and `esModuleInterop: false`. Fix those deprecation errors in `server/tsconfig.json` and `client/tsconfig.json` without setting `ignoreDeprecations`. Then 7 is only a compiler swap.
  3. **TypeScript 7 everywhere** once typescript-eslint and ts-jest list it as supported. Meanwhile `@typescript/native-preview` can run `tsgo --noEmit` beside `tsc` as a speed check.
- **Effort:** step 2 takes an hour or two. Step 3 waits upstream. Close #104 when MS-7 merges and leave #95 open.

### ESLint 8 and 9 to 10 (#59, #102, #106), with @eslint/js 10 (#55, #66)

- **Blocked:** eslint-plugin-react 7.37.5 (the latest) accepts ESLint `^3 … ^9.7` only. typescript-eslint and eslint-plugin-react-hooks already accept 10.
- **Engines:** ESLint 10 needs Node `^20.19 || ^22.13 || >=24`. CI's `setup-node` with `node-version: 20` gets the latest 20.x, which passes, but this is another reason to move to Node 24.
- **Client ESLint 8 (#106):** `client/package.json` carries ESLint 8 and a `client/src/eslint.config.mjs` that nothing runs. CI lints client from the root config. The Vite move (MS-7) deletes both, which makes #106 moot.
- **Steps when unblocked:**
  1. Bump `eslint` and `@eslint/js` in root and server together.
  2. `eslint.config.js` is already flat config, so expect only rule changes from the new `recommended` set.
  3. Run `npm run lint` and keep it at 0 errors.
- **Effort:** an hour once eslint-plugin-react supports 10.

### Stripe 17.7 to 22.4 (#100)

- **Why it matters:** each Stripe major pins a newer API version. 22.4 pins `2026-07-29.dahlia`. `server/src/services/stripe.service.ts:66` creates the client with `new Stripe(key)` and no `apiVersion`, so the API version changes silently with the package.
- **Known break:** `stripe.service.ts:527` reads `sub.current_period_end`. Since API `2025-03-31.basil` (Stripe 18), the period fields live on the subscription items, not the subscription. After the upgrade this fails the typecheck, and on the old code path it would store a null period end.
- **Steps:**
  1. Pin `apiVersion` explicitly on the current SDK first, so the upgrade becomes a visible one-line change.
  2. Read the Stripe changelog for each version from acacia to dahlia, for the objects we touch: Subscription, Checkout Session, Billing Portal session, Invoice, and the webhook events in the billing webhook handler.
  3. Move period reads to `sub.items.data[0].current_period_end`.
  4. Update the webhook endpoint's API version in the Stripe dashboard to the same version. **This is an owner step**, because it changes the payload of live events.
  5. Repeat the test-mode run recorded in `docs/screenshots/billing/` with the Stripe CLI.
- **Gate:** test mode only. Live mode stays with the owner.
- **Effort:** a day. **Risk:** high if done blind. Do it before payments go live, not after.

### ioredis 5.11 to 6.0 (#96)

- **Breaking:** needs Node 20 or newer (fine) and speaks RESP3 by default. Production Redis is `redis:7-alpine`, which supports RESP3, but reply shapes differ for some commands.
- **Our use:** one client in `server/src/utils/database.ts:27`. It is used for sessions, the token blocklist and readiness pings, and does no pub/sub.
- **Steps:**
  1. Upgrade with `protocol: 2` set in the constructor options, which keeps v5's wire protocol.
  2. Run the server tests.
  3. Run the compose stack and sign in, sign out (the blocklist), and check `/readyz`.
  4. Drop `protocol: 2` later as a separate change after a soak.
- **Effort:** an hour. **Risk:** low with `protocol: 2`.

### Cypress 14.5 to 15 (#61)

- **Engines:** Node `^20.1 || ^22 || >=24`, so it runs on today's CI. Read the 15.0 changelog for removed commands and config keys before bumping.
- **Steps:**
  1. Bump in root.
  2. Run the four spec folders (`admin`, `auth`, `hr`, `monitor`) against `docker compose up`.
  3. Fix any removed config keys in `cypress.config.mjs`.
- **Note:** `e2e.yml` is manual-only, so nothing in CI catches a Cypress break. Run it locally.
- **Effort:** an hour or two.

## Other majors in the backlog

| PR              | Update                                            | Plan                                                                                                                                                                                                                                                                                                                                |
| --------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #93             | client image `node:20-alpine` to `node:25-alpine` | **Don't take 25.** It is an odd-numbered, short-lived release. Move all three Dockerfiles, `ci.yml`, `e2e.yml` and the `engines` fields to **Node 24 LTS** in one change, then close #93. Before the move, check that the Pi overlay (`~/minishift-deploy/docker-compose.pi.yml`, not in this repo) has no Node pin of its own.     |
| #34             | scheduler image `python:3.11-slim` to `3.14-slim` | Check that ortools 9.15 publishes cp314 wheels for both linux/amd64 and **linux/arm64** (the Pi). Move `ci.yml`'s `python-version` at the same time, then run the scheduler tests. If an arm64 wheel is missing, go to 3.13 instead.                                                                                                |
| #48             | server `express` 4.21 to 5.2, `@types/express` 5  | Root is already on Express 5; server isn't. Breaking for us: path syntax (`/profile/:userId?` in `auth.routes.ts` becomes `{/:userId}`), `req.query` becoming read-only, and rejected promises reaching the error handler, which makes `asyncHandler` redundant. Half a day with the integration tests.                             |
| #98             | `bcryptjs` 2.4 to 3.0                             | v3 ships its own types (drop `@types/bcryptjs`) and is ESM-first. It still verifies the `$2a$` hashes we have stored; new hashes become `$2b$`. Check that the CJS import in `utils/auth.ts`, `api-key.service.ts` and `getting-started.service.ts` still compiles, and add a test that compares against a stored v2 hash. An hour. |
| #95             | server TypeScript 6                               | See TypeScript above.                                                                                                                                                                                                                                                                                                               |
| #63, #105, #107 | `@types/node` 24 to 26                            | Keep `@types/node` on the **runtime's** major, not the latest. Take `^24` with the Node 24 move and close these.                                                                                                                                                                                                                    |
| #65, #103       | `globals` 16 to 17                                | Do it with ESLint 10.                                                                                                                                                                                                                                                                                                               |
| #99             | `@testing-library/jest-dom` 6 to 7                | Needs Node 22 or newer, so it waits for the Node move. Under Vitest (MS-7) the import becomes `@testing-library/jest-dom/vitest`.                                                                                                                                                                                                   |
| #68             | `@testing-library/user-event` 13 to 14            | The API is async (`await user.click(...)` after `userEvent.setup()`). Our tests use `fireEvent` and Testing Library queries, so this is a package bump. Do it with or after MS-7.                                                                                                                                                   |
| #101            | `web-vitals` 2 to 6                               | `client/src/reportWebVitals.ts` calls the `getCLS`/`getFID` API that v3 removed, and `index.tsx` calls it with no handler, so it does nothing. Delete the file and the dependency (part of MS-7). That closes #101.                                                                                                                 |
| (in #92)        | `@types/supertest` 6 to 7                         | A types-only major. Bump it with the next root test change and run the server integration tests' typecheck.                                                                                                                                                                                                                         |

## Housekeeping suggestions (not done)

- After the Node 24 move, dependabot's npm 11 lockfiles will pass `npm ci` again, and the PRs become trustworthy on their own.
- Consider `ignore` rules in `.github/dependabot.yml` for TypeScript `>=7` and ESLint `>=10` until their blockers clear, so the same blocked PRs stop being rebased every week.
- The root `package.json` lists `express`, `react` and `cookie-parser` as runtime dependencies, though nothing at the root ships. They pull a moderate `qs` advisory into the root audit (cypress pins `qs` 6.14.2). Moving them to `devDependencies`, or removing them if unused, would clear it.
