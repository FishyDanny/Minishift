import { parseEarlyAccess } from '@shared/types/plans';

/**
 * True while this build is a free early access build: no prices, no plan
 * badges, and /billing is the early access page rather than the plans page.
 *
 * Read from REACT_APP_EARLY_ACCESS at BUILD time (CRA inlines it), so changing
 * it means rebuilding the client. Unset means on, which keeps every existing
 * build free; only REACT_APP_EARLY_ACCESS=false shows the paid plans. Set it
 * together with the server's EARLY_ACCESS: see shared/types/plans.ts.
 *
 * `process.env.REACT_APP_EARLY_ACCESS` must stay written out in full. CRA
 * substitutes that exact expression; a guard on `process` or a destructured
 * read would leave it undefined in the browser.
 */
export const EARLY_ACCESS: boolean = parseEarlyAccess(
  process.env.REACT_APP_EARLY_ACCESS,
);
