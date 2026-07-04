# HR Module — Spec

> Minishift-native equivalent of an onboarding/offboarding + policy management system.
> Clean-room implementation — no code or schemas copied from any employer-internal system.

## Goals

- Turn Minishift from a rostering tool into a full HR surface for small businesses.
- Reuse the existing `profiles` table, RBAC (`admin/manager/team_leader/employee`), and invite-code join flow in `server/src/services/auth.service.ts`.
- Gate behind the **Pro** plan via the `requireActiveSubscription` middleware (extended to check feature scope).

## Data model — `supabase/migrations/003_hr.sql`

New tables (all `company_id`-scoped, matching existing multi-tenancy):

- `policies` — `id`, `company_id`, `title`, `body`, `version INT`, `published_at`, `superseded_by`. Versioned; only one `published` version active per policy.
- `policy_acknowledgements` — `policy_id`, `profile_id`, `acknowledged_at`, `policy_version`. Unique per (policy, profile, version).
- `employee_documents` — `id`, `profile_id`, `company_id`, `type` (contract/ID/cert/other), `storage_path`, `uploaded_at`. Store files in Supabase Storage.
- `onboarding_tasks` — `id`, `company_id`, `profile_id`, `title`, `kind` (policy_ack/doc_upload/profile_complete/...), `status`, `due_at`, `completed_at`.
- `offboarding_tasks` — `id`, `company_id`, `profile_id`, `title`, `kind` (exit_interview/revoke_access/final_pay/return_equipment/...), `status`, `completed_at`.
- `screenings` — `id`, `profile_id`, `company_id`, `kind` (background/reference/working_rights), `status`, `provider_ref`, `result`, `completed_at`.
- `profile_extensions` (or columns on `profiles`) — emergency contact, certifications (JSONB), employment history (JSONB), start_date, end_date.

## Backend — `server/src/`

- `services/policy.service.ts` — CRUD, version + publish, acknowledgement recording, "pending ack" query per profile.
- `services/onboarding.service.ts` — task checklist generation on join (hooks into `auth.service.ts` invite-code branch), progress tracking, completion checks.
- `services/offboarding.service.ts` — checklist creation, access-revocation tracking (integration point only — actual revoke happens in the company's systems), final-pay tracking.
- `services/screening.service.ts` — screening status CRUD.
- `services/profile.service.ts` — enriched profile read/write (extends `controllers/users.controller.ts`).
- `services/violation.service.ts` — aggregates flags from the Monitor module + `services/compliance.service.ts` (existing shift compliance) into a unified violation feed.
- `routes/hr.routes.ts` — mounted in `app.ts` under `/hr` + `/api/hr`, gated by `requireAuth` + `requireActiveSubscription` (Pro) + `requireRole` where admin-only.

## Frontend — `client/src/pages/HR/`

- `HRDashboard.tsx` — onboarding/offboarding pipelines, policy management, employee profiles, violation feed.
- `PolicyManager.tsx` — author/version/publish policies, view acknowledgement status.
- `OnboardingPortal.tsx` (employee self-service) — acknowledge policies, upload docs, complete profile, see task list.
- `EmployeeProfile.tsx` — rich profile view with documents, certifications, history, screenings.
- New `client/src/api/hr.api.ts` following the existing axios pattern in `client/src/api/*.api.ts`.

## Integration points

- **Invite-code join** (`auth.service.ts`) → trigger onboarding-task generation.
- **Existing compliance engine** (`services/compliance.service.ts`) → feeds `violation.service.ts`.
- **Monitor module (M4)** → feeds `violation.service.ts` with flagged-site/consent-breach events.
- **Supabase Storage** → document + policy attachment storage.

## Acceptance criteria

- New hire via invite code sees an onboarding task list and cannot work a shift until required tasks + policy acks are complete (configurable per company).
- Manager can publish a new policy version; employees see "acknowledge" prompt on next login.
- Offboarding a profile generates the checklist and records completion.
- Violation feed surfaces both shift-compliance breaches and monitor flags in one view.
- All HR routes return `402` for non-Pro companies and `403` for non-manager/admin where applicable.
- Jest unit + integration tests for each service; Cypress e2e for onboarding + policy ack flow.

## Legal note

Policies and documents may contain personal/identifying info. Default to Supabase Storage private buckets + RLS; document access audited. No special surveillance consent needed for this module (unlike Monitor).