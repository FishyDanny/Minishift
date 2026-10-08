const mockPurge = jest.fn();
jest.mock('../../../src/data-access/audit.repository', () => ({
  purgeAuditEventsBefore: (...a: unknown[]) => mockPurge(...a),
}));

import {
  DEFAULT_AUDIT_RETENTION_DAYS,
  auditRetentionDays,
  purgeExpiredAuditEvents,
  startAuditRetention,
} from '../../../src/services/audit-retention.job';

describe('auditRetentionDays', () => {
  it('defaults to seven years', () => {
    expect(auditRetentionDays({})).toBe(DEFAULT_AUDIT_RETENTION_DAYS);
    expect(DEFAULT_AUDIT_RETENTION_DAYS).toBe(2555);
  });

  it('takes a whole number of days', () => {
    expect(auditRetentionDays({ AUDIT_RETENTION_DAYS: '1095' })).toBe(1095);
  });

  it.each(['7', '0', '-5', 'a year', '12.5'])(
    'refuses %s, so a typo cannot wipe the trail, and uses the default',
    (value) => {
      expect(auditRetentionDays({ AUDIT_RETENTION_DAYS: value })).toBe(
        DEFAULT_AUDIT_RETENTION_DAYS,
      );
    },
  );
});

describe('purgeExpiredAuditEvents', () => {
  beforeEach(() => mockPurge.mockReset());

  it('deletes events older than the retention period', async () => {
    mockPurge.mockResolvedValue(3);
    const now = new Date('2026-10-07T00:00:00.000Z');
    expect(await purgeExpiredAuditEvents(now, 100)).toBe(3);
    const [cutoff, batch] = mockPurge.mock.calls[0];
    expect((cutoff as Date).toISOString()).toBe('2026-06-29T00:00:00.000Z');
    expect(batch).toBe(5000);
  });

  it('keeps going while batches come back full, and stops at the first short one', async () => {
    mockPurge
      .mockResolvedValueOnce(5000)
      .mockResolvedValueOnce(5000)
      .mockResolvedValueOnce(12);
    expect(await purgeExpiredAuditEvents(new Date(), 100)).toBe(10012);
    expect(mockPurge).toHaveBeenCalledTimes(3);
  });

  it('stops after a bounded number of batches in one run', async () => {
    mockPurge.mockResolvedValue(5000);
    await purgeExpiredAuditEvents(new Date(), 100);
    expect(mockPurge).toHaveBeenCalledTimes(40);
  });
});

describe('startAuditRetention', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockPurge.mockReset();
    mockPurge.mockResolvedValue(0);
  });
  afterEach(() => jest.useRealTimers());

  it('purges ten minutes after boot, then daily, and can be stopped', async () => {
    const stop = startAuditRetention();
    expect(mockPurge).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(10 * 60_000);
    expect(mockPurge).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(24 * 3_600_000);
    expect(mockPurge.mock.calls.length).toBeGreaterThanOrEqual(2);
    stop();
    const calls = mockPurge.mock.calls.length;
    await jest.advanceTimersByTimeAsync(48 * 3_600_000);
    expect(mockPurge).toHaveBeenCalledTimes(calls);
  });

  it('survives a failing purge and tries again', async () => {
    mockPurge.mockRejectedValueOnce(new Error('database down'));
    const stop = startAuditRetention();
    await jest.advanceTimersByTimeAsync(10 * 60_000);
    await jest.advanceTimersByTimeAsync(24 * 3_600_000);
    expect(mockPurge.mock.calls.length).toBeGreaterThanOrEqual(2);
    stop();
  });
});
