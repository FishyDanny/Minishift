import { parseEarlyAccess } from '../../../shared/types/plans';

/**
 * Whether the server runs as a free early access build, from `EARLY_ACCESS`.
 *
 * On unless the variable is set to "false" (see parseEarlyAccess), so a
 * deployment that has never heard of the setting keeps behaving as it did:
 * nothing is charged, checkout is refused and every payment-only limit is
 * lifted, even if Stripe keys are present. Read on every call rather than
 * once at import, so tests and a restarted container see the current value.
 */
export function isEarlyAccess(env: NodeJS.ProcessEnv = process.env): boolean {
  return parseEarlyAccess(env.EARLY_ACCESS);
}
