# Minishift client

The React single-page app, built with [Vite](https://vite.dev) and tested with [Vitest](https://vitest.dev). It moved off Create React App in October 2026 (MS-7). The commands, the port, the output folder and the environment variable names stayed the same.

## Scripts

| Command             | What it does                                                                                          |
| ------------------- | ----------------------------------------------------------------------------------------------------- |
| `npm start`         | Dev server with hot reload on http://localhost:3000 (`npm run dev` does the same)                     |
| `npm test`          | Runs the Vitest suites once, in jsdom. `npm run test:watch` re-runs on change                         |
| `npm run typecheck` | `tsc --noEmit` for the app (`tsconfig.json`) and for `vite.config.ts` (`tsconfig.node.json`)          |
| `npm run build`     | Typecheck, then a production build into `build/`. The Dockerfile, Vercel and Render serve that folder |
| `npm run preview`   | Serves `build/` on port 3000 to check a production build locally                                      |

## Environment variables

These are read at **build** time and inlined into the JavaScript, so anything set here is public.

| Variable                 | Default                 | Meaning                                                                               |
| ------------------------ | ----------------------- | ------------------------------------------------------------------------------------- |
| `REACT_APP_BACKEND_URL`  | `http://localhost:3080` | API origin, or a same-origin path such as `/api` when nginx or Vercel proxies the API |
| `REACT_APP_EARLY_ACCESS` | on                      | Anything but `false` builds the free early access client (see `src/earlyAccess.ts`)   |

They keep their Create React App names: `vite.config.ts` sets `envPrefix: ['VITE_', 'REACT_APP_']`, so the Dockerfile build args, both compose files and the Pi overlay need no change. Source reads them as `import.meta.env.REACT_APP_*`, typed in `src/vite-env.d.ts`, and must write each name out in full so Vite can replace it. New variables can use either prefix. Values come from the process environment first, then `.env` files in this folder.

## Notes

- `@shared/*` resolves to `../shared/*` (the alias is in `vite.config.ts`, the matching `paths` in `tsconfig.json`).
- Tests use Vitest globals (`describe`, `it`, `expect`, `vi`) and the jest-dom matchers from `src/setupTests.ts`. Mocks are reset before every test, as they were under Create React App.
