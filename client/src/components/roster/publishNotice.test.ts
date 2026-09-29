import { publishNoticeText } from './publishNotice';
import type { RosterPublishResult } from '@shared/types/roster.types';

const result = (
  staffNotified: number,
  emailEnabled: boolean,
): RosterPublishResult => ({
  publishedAt: '2026-10-04T10:00:00.000Z',
  rosterIds: [1],
  shiftsPublished: 21,
  receiptId: 3,
  notices: { staffNotified, emailEnabled },
});

describe('publishNoticeText', () => {
  it('says nothing while email only logs on the server', () => {
    expect(publishNoticeText(result(6, false))).toBe('');
  });

  it('counts the people emailed once email is on', () => {
    expect(publishNoticeText(result(6, true))).toBe(' 6 people emailed.');
    expect(publishNoticeText(result(1, true))).toBe(' 1 person emailed.');
    expect(publishNoticeText(result(0, true))).toBe('');
  });
});
