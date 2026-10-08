import { purgeAuditEventsBefore } from '../data-access/audit.repository';
import { logger } from '../utils/logger';

/**
 * How long audit events are kept (#4). The default is seven years, the length
 * of time employment time-and-wages records are kept under Fair Work rules
 * (confirm with an adviser); a venue's own advice may say shorter.
 * AUDIT_RETENTION_DAYS overrides it. Anything under 90 days is refused and
 * the default used, so a typo cannot wipe the trail.
 */
export const DEFAULT_AUDIT_RETENTION_DAYS = 2555;
export const MIN_AUDIT_RETENTION_DAYS = 90;

/** Rows deleted per statement, so a large purge never holds the table. */
const BATCH_SIZE = 5000;
const MAX_BATCHES_PER_RUN = 40;

const DAY_MS = 86_400_000;

export function auditRetentionDays(
  env: NodeJS.ProcessEnv = process.env,
): number {
  const raw = env.AUDIT_RETENTION_DAYS;
  if (raw === undefined || raw.trim() === '')
    return DEFAULT_AUDIT_RETENTION_DAYS;
  const days = Number(raw);
  if (!Number.isInteger(days) || days < MIN_AUDIT_RETENTION_DAYS) {
    logger.warn(
      { configured: raw },
      `AUDIT_RETENTION_DAYS must be a whole number of at least ${MIN_AUDIT_RETENTION_DAYS}; using ${DEFAULT_AUDIT_RETENTION_DAYS}`,
    );
    return DEFAULT_AUDIT_RETENTION_DAYS;
  }
  return days;
}

/** Deletes events past retention, in batches. Returns how many went. */
export async function purgeExpiredAuditEvents(
  now: Date = new Date(),
  days: number = auditRetentionDays(),
): Promise<number> {
  const cutoff = new Date(now.getTime() - days * DAY_MS);
  let total = 0;
  for (let batch = 0; batch < MAX_BATCHES_PER_RUN; batch += 1) {
    const deleted = await purgeAuditEventsBefore(cutoff, BATCH_SIZE);
    total += deleted;
    if (deleted < BATCH_SIZE) break;
  }
  return total;
}

/**
 * Runs the purge once a day for as long as the process lives, the first time
 * ten minutes after boot. In-process because there is one backend container;
 * the docs mention cron endpoints that do not exist. Two backends would only
 * purge twice, which is harmless. A failure is logged and tried again
 * tomorrow. Returns a function that stops it.
 */
export function startAuditRetention(): () => void {
  const run = async (): Promise<void> => {
    try {
      const purged = await purgeExpiredAuditEvents();
      if (purged > 0)
        logger.info({ purged }, 'audit events past retention deleted');
    } catch (err) {
      logger.error({ err }, 'audit retention purge failed');
    }
  };
  const first = setTimeout(() => void run(), 10 * 60_000);
  const daily = setInterval(() => void run(), DAY_MS);
  // Neither timer keeps the process alive on its own.
  first.unref();
  daily.unref();
  return () => {
    clearTimeout(first);
    clearInterval(daily);
  };
}
