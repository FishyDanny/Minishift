import {
  planNotifications,
  type PlanContext,
} from '../../../src/services/notification-plan';
import type { RecordedAuditEvent } from '../../../src/services/audit.service';
import type { AuditEventType } from '../../../../shared/types/audit.types';

const ctx = (over: Partial<PlanContext> = {}): PlanContext => ({
  shift: {
    start: '2026-10-04T19:00:00.000Z',
    end: '2026-10-05T03:00:00.000Z',
  },
  shiftPublished: true,
  bidderIds: [],
  managerIds: ['mgr-1', 'mgr-2'],
  timeZone: 'Australia/Sydney',
  ...over,
});

const event = (
  type: AuditEventType,
  over: Partial<RecordedAuditEvent> = {},
): RecordedAuditEvent => ({
  id: 9,
  companyId: 'co-1',
  type,
  actor: { kind: 'user', profileId: 'mgr-1', apiKeyId: null },
  shiftId: 41,
  detail: {},
  ...over,
});

const summary = (planned: ReturnType<typeof planNotifications>) =>
  planned.map((n) => `${n.recipientId}:${n.type}`);

describe('planNotifications: shifts', () => {
  it('tells a person about a new shift once its week is published, on the venue’s clock', () => {
    const planned = planNotifications(
      event('shift.assigned', {
        detail: { fromEmployeeId: null, toEmployeeId: 'sara' },
      }),
      ctx(),
    );
    expect(summary(planned)).toEqual(['sara:shift_assigned']);
    expect(planned[0].body).toBe(
      'You have a new shift: Mon 5 Oct 06:00 to 14:00.',
    );
  });

  it('says nothing about a shift whose week is still a draft', () => {
    const planned = planNotifications(
      event('shift.assigned', { detail: { toEmployeeId: 'sara' } }),
      ctx({ shiftPublished: false }),
    );
    expect(planned).toEqual([]);
  });

  it('tells the person who lost a shift, as well as the one who got it', () => {
    const planned = planNotifications(
      event('shift.assigned', {
        detail: { fromEmployeeId: 'jo', toEmployeeId: 'sara' },
      }),
      ctx(),
    );
    expect(summary(planned).sort()).toEqual([
      'jo:shift_removed',
      'sara:shift_assigned',
    ]);
  });

  it('tells the holder about an edit, a cancellation and an unassignment', () => {
    const updated = planNotifications(
      event('shift.updated', { subjectEmployeeId: 'sara' }),
      ctx(),
    );
    expect(summary(updated)).toEqual(['sara:shift_changed']);
    const cancelled = planNotifications(
      event('shift.cancelled', { subjectEmployeeId: 'sara' }),
      ctx(),
    );
    expect(cancelled[0].title).toBe('Shift cancelled');
    const removed = planNotifications(
      event('shift.unassigned', { subjectEmployeeId: 'jo' }),
      ctx(),
    );
    expect(summary(removed)).toEqual(['jo:shift_removed']);
  });

  it('never tells people about their own action', () => {
    const planned = planNotifications(
      event('shift.updated', {
        actor: { kind: 'user', profileId: 'sara', apiKeyId: null },
        subjectEmployeeId: 'sara',
      }),
      ctx(),
    );
    expect(planned).toEqual([]);
  });

  it('plans nothing for a deleted shift, an event with no recipient, or one it does not know', () => {
    expect(
      planNotifications(
        event('shift.deleted', { subjectEmployeeId: 'sara' }),
        ctx(),
      ),
    ).toEqual([]);
    expect(planNotifications(event('shift.updated'), ctx())).toEqual([]);
    expect(planNotifications(event('roster.published'), ctx())).toEqual([]);
    expect(planNotifications(event('bid.placed'), ctx())).toEqual([]);
  });

  it('still reads when the shift cannot be found', () => {
    const planned = planNotifications(
      event('shift.updated', { subjectEmployeeId: 'sara' }),
      ctx({ shift: null }),
    );
    expect(planned[0].body).toBe('Your shift was changed. It is now a shift.');
  });
});

describe('planNotifications: bids', () => {
  it('tells the winner they got it, and every other bidder they did not, even in a draft week', () => {
    const planned = planNotifications(
      event('shift.assigned', { detail: { toEmployeeId: 'sara' } }),
      ctx({ shiftPublished: false, bidderIds: ['sara', 'jo', 'kim'] }),
    );
    expect(summary(planned).sort()).toEqual([
      'jo:bid_lost',
      'kim:bid_lost',
      'sara:bid_awarded',
    ]);
  });

  it('is a plain assignment when the person assigned never bid', () => {
    const planned = planNotifications(
      event('shift.assigned', { detail: { toEmployeeId: 'mia' } }),
      ctx({ bidderIds: ['sara'] }),
    );
    expect(summary(planned)).toEqual(['mia:shift_assigned']);
  });
});

describe('planNotifications: trades', () => {
  const trade = {
    ownerId: 'owner',
    offeringEmployeeId: 'offerer',
    ownerLabel: 'Sara Kaur',
    offeringLabel: 'Jo Tan',
  };

  it('tells the shift owner an offer arrived, naming who made it', () => {
    const planned = planNotifications(
      event('trade.offered', {
        actor: { kind: 'user', profileId: 'offerer', apiKeyId: null },
        detail: trade,
      }),
      ctx(),
    );
    expect(summary(planned)).toEqual(['owner:trade_offer_received']);
    expect(planned[0].body).toContain('Jo Tan');
  });

  it('tells every manager once the owner has accepted, and not the owner', () => {
    const planned = planNotifications(
      event('trade.owner_accepted', {
        actor: { kind: 'user', profileId: 'owner', apiKeyId: null },
        detail: trade,
      }),
      ctx(),
    );
    expect(summary(planned)).toEqual([
      'mgr-1:trade_owner_accepted',
      'mgr-2:trade_owner_accepted',
    ]);
  });

  it('tells the offerer when the owner declines', () => {
    const planned = planNotifications(
      event('trade.owner_rejected', { detail: trade }),
      ctx(),
    );
    expect(summary(planned)).toEqual(['offerer:trade_rejected']);
  });

  it('tells both people an approval or a rejection, with the reason', () => {
    const approved = planNotifications(
      event('trade.approved', { detail: trade }),
      ctx(),
    );
    expect(summary(approved).sort()).toEqual([
      'offerer:trade_approved',
      'owner:trade_approved',
    ]);
    const rejected = planNotifications(
      event('trade.rejected', {
        detail: { ...trade, reason: 'Short staffed' },
      }),
      ctx(),
    );
    expect(summary(rejected).sort()).toEqual([
      'offerer:trade_rejected',
      'owner:trade_rejected',
    ]);
    expect(rejected[0].body).toBe(
      'Your shift trade was declined: Short staffed',
    );
  });

  it('only ever links to a page inside the app', () => {
    const all = [
      event('trade.offered', { detail: trade }),
      event('trade.approved', { detail: trade }),
      event('shift.updated', { subjectEmployeeId: 'sara' }),
    ].flatMap((e) => planNotifications(e, ctx()));
    for (const n of all) expect(n.link).toMatch(/^\//);
  });
});
