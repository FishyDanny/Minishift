import type { RosterPublishResult } from '@shared/types/roster.types';

/**
 * The toast's last sentence after a publish: how many people were emailed, or
 * nothing while email only logs on the server (#122, #73).
 */
export function publishNoticeText(result: RosterPublishResult): string {
  const n = result.notices?.staffNotified ?? 0;
  if (!result.notices?.emailEnabled || n === 0) return '';
  return n === 1 ? ' 1 person emailed.' : ` ${n} people emailed.`;
}
