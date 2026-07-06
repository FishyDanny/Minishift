## Summary

<!-- One or two sentences describing what this PR does. -->

## What changed & why

<!-- Bullet list of the changes and the reasoning behind them. -->

## Screenshots / recordings

<!-- If the change touches the UI, attach a screenshot or short recording. Otherwise delete this section. -->

## Checklist

- [ ] Tests added / updated
- [ ] `npm run lint` passes
- [ ] `npm run check-format` passes
- [ ] Typecheck passes (`npx tsc --noEmit` in `server/` and `client/`)
- [ ] Server jest passes (`npm --prefix server test`)
- [ ] Python unittest passes (scheduler microservice, if touched)
- [ ] Docker build succeeds for affected image(s)
- [ ] Docs updated (README / CONTRIBUTING / ROADMAP) if relevant
- [ ] Migrations noted (Supabase `db push` / `supabase/migrations/`)

## Related issues

<!-- e.g. Closes #42 -->
