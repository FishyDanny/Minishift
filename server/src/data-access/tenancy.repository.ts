import { pool } from '../utils/database';

/**
 * Ownership checks for ids that arrive from the client.
 *
 * A handler that takes a shift, roster, profile or template id from the
 * request checks it here against the caller's company before acting on it,
 * and answers 404 on a miss. Every table listed carries company_id; the
 * template tables gained theirs in migration 010.
 */
export type TenantTable =
  | 'shifts'
  | 'rosters'
  | 'profiles'
  | 'availabilities'
  | 'trades'
  | 'templates'
  | 'template_roster'
  | 'template_shifts';

type IdKind = 'bigint' | 'uuid';

// Table names come from this closed union, never from a request, which is
// what makes interpolating them into the SQL below safe.
const ID_KIND: Record<TenantTable, IdKind> = {
  shifts: 'bigint',
  rosters: 'bigint',
  profiles: 'uuid',
  availabilities: 'uuid',
  trades: 'uuid',
  templates: 'bigint',
  template_roster: 'bigint',
  template_shifts: 'bigint',
};

const ID_PATTERN: Record<IdKind, RegExp> = {
  bigint: /^\d{1,18}$/,
  uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
};

export type TenantId = string | number;

/**
 * True when every id names a row of `table` belonging to `companyId`.
 *
 * Ids are deduplicated first, so a repeated id cannot make up the count for
 * one that belongs elsewhere. A malformed id is a miss rather than a cast
 * error, which would otherwise surface as a 500 naming the column type. An
 * empty list is vacuously true; callers that need at least one id check that
 * themselves.
 */
export async function allInCompany(
  table: TenantTable,
  ids: ReadonlyArray<TenantId>,
  companyId: string,
): Promise<boolean> {
  const unique = [...new Set(ids.map((id) => String(id)))];
  if (unique.length === 0) return true;

  const kind = ID_KIND[table];
  if (!unique.every((id) => ID_PATTERN[kind].test(id))) return false;

  const { rows } = await pool.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM ${table}
     WHERE id = ANY($1::${kind}[]) AND company_id = $2`,
    [unique, companyId],
  );
  return rows[0].n === unique.length;
}

/** True when `id` is present and names a row of `table` in `companyId`. */
export async function inCompany(
  table: TenantTable,
  id: TenantId | null | undefined,
  companyId: string,
): Promise<boolean> {
  if (id === null || id === undefined || id === '') return false;
  return allInCompany(table, [id], companyId);
}
