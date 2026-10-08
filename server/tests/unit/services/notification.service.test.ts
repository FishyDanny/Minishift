const repo = {
  insertNotifications: jest.fn(),
  listForRecipient: jest.fn(),
  countUnread: jest.fn(),
  markRead: jest.fn(),
  markAllRead: jest.fn(),
  markEmailed: jest.fn(),
  getRecipients: jest.fn(),
  getManagerIds: jest.fn(),
  isShiftPublished: jest.fn(),
  purgeNotificationsBefore: jest.fn(),
};
jest.mock('../../../src/data-access/notification.repository', () => ({
  insertNotifications: (...a: unknown[]) => repo.insertNotifications(...a),
  listForRecipient: (...a: unknown[]) => repo.listForRecipient(...a),
  countUnread: (...a: unknown[]) => repo.countUnread(...a),
  markRead: (...a: unknown[]) => repo.markRead(...a),
  markAllRead: (...a: unknown[]) => repo.markAllRead(...a),
  markEmailed: (...a: unknown[]) => repo.markEmailed(...a),
  getRecipients: (...a: unknown[]) => repo.getRecipients(...a),
  getManagerIds: (...a: unknown[]) => repo.getManagerIds(...a),
  isShiftPublished: (...a: unknown[]) => repo.isShiftPublished(...a),
  purgeNotificationsBefore: (...a: unknown[]) =>
    repo.purgeNotificationsBefore(...a),
}));
const mockInsertAudit = jest.fn();
jest.mock('../../../src/data-access/audit.repository', () => ({
  insertAuditEvent: (...a: unknown[]) => mockInsertAudit(...a),
  getProfileLabels: jest.fn(async () => new Map<string, string>()),
}));
const mockShift = jest.fn();
jest.mock('../../../src/data-access/shift.repository', () => ({
  getShiftById: (...a: unknown[]) => mockShift(...a),
}));
jest.mock('../../../src/data-access/bid.repository', () => ({
  fetchBidderIdsForShift: jest.fn(async () => ['sara', 'jo']),
}));
jest.mock('../../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async () => ({ timezone: 'Australia/Sydney' })),
}));
jest.mock('../../../src/data-access/roster-notice.repository', () => ({
  getVenueName: jest.fn(async () => 'Laneway Cafe'),
}));

import {
  NotificationService,
  notificationEmailMode,
  notificationRetentionDays,
  notifyForAuditEvent,
  registerNotificationListener,
  resetNotificationListenerForTests,
} from '../../../src/services/notification.service';
import { AuditService } from '../../../src/services/audit.service';
import {
  EmailService,
  MemoryTransport,
} from '../../../src/services/email.service';
import { userActor } from '../../../src/utils/audit-actor';
import { logger } from '../../../src/utils/logger';

const outbox = new MemoryTransport();
const NOTE = {
  recipientId: 'sara',
  type: 'shift_changed' as const,
  title: 'Shift changed',
  body: 'Your shift was changed. It is now Mon 5 Oct 06:00 to 14:00.',
  link: '/dashboard',
};

describe('NotificationService.deliver', () => {
  const saved = process.env.NOTIFICATION_EMAIL;
  beforeEach(() => {
    jest.clearAllMocks();
    outbox.clear();
    EmailService.setTransport(outbox);
    delete process.env.NOTIFICATION_EMAIL;
    repo.insertNotifications.mockImplementation(async (rows: unknown[]) =>
      (rows as Array<Record<string, unknown>>).map((r, i) => ({
        ...r,
        id: `n-${i}`,
      })),
    );
    repo.getRecipients.mockResolvedValue([
      {
        id: 'sara',
        email: 'sara@laneway.test',
        first_name: 'Sara',
        is_sample: false,
      },
      {
        id: 'demo',
        email: 'demo@sample.minishift.invalid',
        first_name: 'Demo',
        is_sample: true,
      },
    ]);
  });
  afterAll(() => {
    if (saved === undefined) delete process.env.NOTIFICATION_EMAIL;
    else process.env.NOTIFICATION_EMAIL = saved;
  });

  it('stores the notification and emails a critical one, naming only the recipient’s own shift', async () => {
    await NotificationService.deliver('co-1', [NOTE], 9);
    expect(repo.insertNotifications.mock.calls[0][0][0]).toMatchObject({
      companyId: 'co-1',
      recipientId: 'sara',
      sourceEventId: 9,
    });
    expect(outbox.outbox).toHaveLength(1);
    expect(outbox.outbox[0]).toMatchObject({
      kind: 'notification',
      to: 'sara@laneway.test',
      subject: 'Laneway Cafe: Shift changed',
    });
    expect(outbox.outbox[0].text).toContain('Hi Sara,');
    expect(outbox.outbox[0].text).toContain(NOTE.body);
    expect(outbox.outbox[0].text).toMatch(/\/dashboard$/m);
    expect(repo.markEmailed).toHaveBeenCalledWith(['n-0']);
  });

  it('keeps an in-app-only notification out of email', async () => {
    await NotificationService.deliver(
      'co-1',
      [{ ...NOTE, type: 'trade_offer_received' }],
      9,
    );
    expect(outbox.outbox).toHaveLength(0);
  });

  it('sends no email at all when switched off', async () => {
    process.env.NOTIFICATION_EMAIL = 'off';
    await NotificationService.deliver('co-1', [NOTE], 9);
    expect(repo.insertNotifications).toHaveBeenCalled();
    expect(outbox.outbox).toHaveLength(0);
  });

  it('never emails sample staff', async () => {
    await NotificationService.deliver(
      'co-1',
      [{ ...NOTE, recipientId: 'demo' }],
      9,
    );
    expect(outbox.outbox).toHaveLength(0);
  });

  it('emails nobody twice for an event it already told them about', async () => {
    repo.insertNotifications.mockResolvedValue([]);
    await NotificationService.deliver('co-1', [NOTE], 9);
    expect(outbox.outbox).toHaveLength(0);
  });

  it('does nothing for an empty plan', async () => {
    await NotificationService.deliver('co-1', [], 9);
    expect(repo.insertNotifications).not.toHaveBeenCalled();
  });
});

describe('the audit listener', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    AuditService.clearListeners();
    resetNotificationListenerForTests();
    outbox.clear();
    EmailService.setTransport(outbox);
    mockInsertAudit.mockResolvedValue(77);
    repo.insertNotifications.mockImplementation(async (rows: unknown[]) =>
      (rows as Array<Record<string, unknown>>).map((r, i) => ({
        ...r,
        id: `n-${i}`,
      })),
    );
    repo.getRecipients.mockResolvedValue([
      {
        id: 'sara',
        email: 'sara@laneway.test',
        first_name: 'Sara',
        is_sample: false,
      },
    ]);
    repo.isShiftPublished.mockResolvedValue(true);
    mockShift.mockResolvedValue({
      id: '41',
      company_id: 'co-1',
      employee_id: 'sara',
      time_start: new Date('2026-10-04T19:00:00.000Z'),
      time_end: new Date('2026-10-05T03:00:00.000Z'),
      role_tag: 'employee',
      status: 'scheduled',
    });
  });

  it('turns a recorded shift edit into a notification and an email, end to end', async () => {
    registerNotificationListener();
    await AuditService.recordShiftEdit(
      {
        id: 41,
        companyId: 'co-1',
        employeeId: 'sara',
        start: '2026-10-04T19:00:00.000Z',
        end: '2026-10-05T02:00:00.000Z',
        roleTag: 'employee',
        location: null,
        status: 'scheduled',
      },
      {
        id: 41,
        companyId: 'co-1',
        employeeId: 'sara',
        start: '2026-10-04T19:00:00.000Z',
        end: '2026-10-05T03:00:00.000Z',
        roleTag: 'employee',
        location: null,
        status: 'scheduled',
      },
      userActor('mgr-1'),
    );
    expect(repo.insertNotifications.mock.calls[0][0][0]).toMatchObject({
      recipientId: 'sara',
      type: 'shift_changed',
      sourceEventId: 77,
    });
    expect(outbox.outbox).toHaveLength(1);
  });

  it('registers once, however often it is asked', async () => {
    registerNotificationListener();
    registerNotificationListener();
    await AuditService.record({
      companyId: 'co-1',
      type: 'shift.updated',
      actor: userActor('mgr-1'),
      shiftId: 41,
      subjectEmployeeId: 'sara',
    });
    expect(repo.insertNotifications).toHaveBeenCalledTimes(1);
  });

  it('does no lookups for an event that cannot notify anyone', async () => {
    await notifyForAuditEvent({
      id: 1,
      companyId: 'co-1',
      type: 'bid.placed',
      actor: userActor('sara'),
      detail: {},
    });
    expect(repo.isShiftPublished).not.toHaveBeenCalled();
    expect(repo.insertNotifications).not.toHaveBeenCalled();
  });

  it('cannot undo the audit event or the shift change when it fails', async () => {
    const errorLog = jest.spyOn(logger, 'error').mockImplementation(() => {});
    registerNotificationListener();
    repo.insertNotifications.mockRejectedValue(
      new Error('notifications table locked'),
    );
    await expect(
      AuditService.record({
        companyId: 'co-1',
        type: 'shift.updated',
        actor: userActor('mgr-1'),
        shiftId: 41,
        subjectEmployeeId: 'sara',
      }),
    ).resolves.toBeUndefined();
    expect(mockInsertAudit).toHaveBeenCalledTimes(1);
    expect(errorLog).toHaveBeenCalled();
    errorLog.mockRestore();
  });

  it('tells managers when a trade needs approval', async () => {
    repo.getManagerIds.mockResolvedValue(['mgr-1', 'mgr-2']);
    await notifyForAuditEvent({
      id: 5,
      companyId: 'co-1',
      type: 'trade.owner_accepted',
      actor: userActor('owner'),
      shiftId: 10,
      detail: { ownerLabel: 'Sara Kaur', offeringLabel: 'Jo Tan' },
    });
    const rows = repo.insertNotifications.mock.calls[0][0] as Array<{
      recipientId: string;
    }>;
    expect(rows.map((r) => r.recipientId)).toEqual(['mgr-1', 'mgr-2']);
  });
});

describe('reading', () => {
  beforeEach(() => jest.clearAllMocks());

  it('lists a page, with the unread count and a marker for older ones', async () => {
    const row = (id: string, at: string) => ({ id, createdAt: at });
    repo.listForRecipient.mockResolvedValue([
      row('3', '2026-10-03T00:00:00.000Z'),
      row('2', '2026-10-02T00:00:00.000Z'),
      row('1', '2026-10-01T00:00:00.000Z'),
    ]);
    repo.countUnread.mockResolvedValue(2);
    const page = await NotificationService.list('co-1', 'sara', null, 2);
    expect(repo.listForRecipient).toHaveBeenCalledWith('co-1', 'sara', null, 3);
    expect(page.notifications.map((n) => n.id)).toEqual(['3', '2']);
    expect(page).toMatchObject({
      unread: 2,
      nextBefore: '2026-10-02T00:00:00.000Z',
    });
  });

  it('answers 404 for a notification that is not theirs, or not an id', async () => {
    repo.markRead.mockResolvedValue(false);
    await expect(
      NotificationService.markRead(
        'co-1',
        'sara',
        '11111111-1111-4111-8111-111111111111',
      ),
    ).rejects.toMatchObject({ statusCode: 404 });
    await expect(
      NotificationService.markRead('co-1', 'sara', 'not-a-uuid'),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(repo.markRead).toHaveBeenCalledTimes(1);
  });
});

describe('settings', () => {
  it('emails critical events unless switched off', () => {
    expect(notificationEmailMode({})).toBe('critical');
    expect(notificationEmailMode({ NOTIFICATION_EMAIL: 'OFF' })).toBe('off');
    expect(notificationEmailMode({ NOTIFICATION_EMAIL: 'critical' })).toBe(
      'critical',
    );
  });

  it('keeps notifications 90 days unless told otherwise, and refuses a tiny value', () => {
    expect(notificationRetentionDays({})).toBe(90);
    expect(
      notificationRetentionDays({ NOTIFICATION_RETENTION_DAYS: '30' }),
    ).toBe(30);
    expect(
      notificationRetentionDays({ NOTIFICATION_RETENTION_DAYS: '1' }),
    ).toBe(90);
  });
});
