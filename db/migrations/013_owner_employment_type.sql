-- ============================================================
-- 013_owner_employment_type.sql (#124). Idempotent.
--
-- Signing up with a venue name created the owner with the column
-- default, 'casual'. New owners are now 'full-time' (auth.service.ts).
-- This fixes existing venues: the first admin of each company, the
-- person who created it, if still on the default. Anyone the owner
-- set to casual on purpose after that is indistinguishable from the
-- default, which is accepted: owners are not rostered by the solver.
-- ============================================================

UPDATE profiles p
SET employment_type = 'full-time'
WHERE p.role = 'admin'
  AND p.employment_type = 'casual'
  AND NOT COALESCE(p.is_sample, false)
  AND p.id = (
    SELECT first_admin.id FROM profiles first_admin
    WHERE first_admin.company_id = p.company_id
      AND first_admin.role = 'admin'
    ORDER BY first_admin.created_at, first_admin.id
    LIMIT 1
  );
