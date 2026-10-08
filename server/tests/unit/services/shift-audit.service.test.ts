/**
 * Every ShiftService write records an audit event after it succeeds (#4), and
 * a failure to record never undoes or fails the write. The audit repository
 * and the shift repository are faked; AuditService itself is real.
 */
const mockInsertAudit = jest.fn();
jest.mock('../../../src/data-access/audit.repository', () => ({
  insertAuditEvent: (...a: unknown[]) => mockInsertAudit(...a),
  getProfileLabels: jest.fn(async () => new Map<string, string>()),
}));

const repo = {
  getShiftById: jest.fn(),
  createShift: jest.fn(),
  createShiftNoRoster: jest.fn(),
  assignShift: jest.fn(),
  updateShift: jest.fn(),
  deleteShift: jest.fn(),
  getShiftAssignees: jest.fn(),
  updateShiftEmployee: jest.fn(),
  getScheduledShiftsByEmployee: jest.fn(),
  getShiftWithTradingStatus: jest.fn(),
  updateShiftTradingStatus: jest.fn(),
  cancelShiftPost: jest.fn(),
  cancelRelatedTrades: jest.fn(),
  checkExistingTradeOffer: jest.fn(),
  insertTradeOffer: jest.fn(),
  getTradeOfferWithShiftOwner: jest.fn(),
  updateTradeOwnerResponse: jest.fn(),
  cancelPreviousAcceptedTrades: jest.fn(),
  getTradeRequestById: jest.fn(),
  approveTradeRequest: jest.fn(),
  swapShiftEmployees: jest.fn(),
  rejectTradeRequest: jest.fn(),
  cancelTradeOffer: jest.fn(),
};
jest.mock('../../../src/data-access/shift.repository', () => ({
  getShiftById: (...a: unknown[]) => repo.getShiftById(...a),
  createShift: (...a: unknown[]) => repo.createShift(...a),
  createShiftNoRoster: (...a: unknown[]) => repo.createShiftNoRoster(...a),
  assignShift: (...a: unknown[]) => repo.assignShift(...a),
  updateShift: (...a: unknown[]) => repo.updateShift(...a),
  deleteShift: (...a: unknown[]) => repo.deleteShift(...a),
  getShiftAssignees: (...a: unknown[]) => repo.getShiftAssignees(...a),
  updateShiftEmployee: (...a: unknown[]) => repo.updateShiftEmployee(...a),
  getScheduledShiftsByEmployee: (...a: unknown[]) =>
    repo.getScheduledShiftsByEmployee(...a),
  getShiftWithTradingStatus: (...a: unknown[]) =>
    repo.getShiftWithTradingStatus(...a),
  updateShiftTradingStatus: (...a: unknown[]) =>
    repo.updateShiftTradingStatus(...a),
  cancelShiftPost: (...a: unknown[]) => repo.cancelShiftPost(...a),
  cancelRelatedTrades: (...a: unknown[]) => repo.cancelRelatedTrades(...a),
  checkExistingTradeOffer: (...a: unknown[]) =>
    repo.checkExistingTradeOffer(...a),
  insertTradeOffer: (...a: unknown[]) => repo.insertTradeOffer(...a),
  getTradeOfferWithShiftOwner: (...a: unknown[]) =>
    repo.getTradeOfferWithShiftOwner(...a),
  updateTradeOwnerResponse: (...a: unknown[]) =>
    repo.updateTradeOwnerResponse(...a),
  cancelPreviousAcceptedTrades: (...a: unknown[]) =>
    repo.cancelPreviousAcceptedTrades(...a),
  getTradeRequestById: (...a: unknown[]) => repo.getTradeRequestById(...a),
  approveTradeRequest: (...a: unknown[]) => repo.approveTradeRequest(...a),
  swapShiftEmployees: (...a: unknown[]) => repo.swapShiftEmployees(...a),
  rejectTradeRequest: (...a: unknown[]) => repo.rejectTradeRequest(...a),
  cancelTradeOffer: (...a: unknown[]) => repo.cancelTradeOffer(...a),
}));

jest.mock('../../../src/data-access/settings.repository', () => ({
  getCompanySettings: jest.fn(async () => ({
    timezone: 'Australia/Sydney',
    maxDailyHours: 12,
    maxMonthlyHours: 152,
    minRestHours: 10,
  })),
}));
jest.mock('../../../src/data-access/roster.repository', () => ({
  findOrCreateRosterForDate: jest.fn(async () => 5),
  updateRoster: jest.fn(async () => undefined),
}));

import { ShiftService } from '../../../src/services/shift.service';
import { AuditService } from '../../../src/services/audit.service';
import { logger } from '../../../src/utils/logger';
import { SOLVER_ACTOR, userActor } from '../../../src/utils/audit-actor';
import { Role } from '../../../../shared/types/user.types';
import type { Shift } from '../../../../shared/types/shift.types';

const MGR = userActor('mgr-1');
const row = (over: Record<string, unknown> = {}) => ({
  id: '41',
  company_id: 'co-1',
  employee_id: null,
  time_start: new Date('2026-10-05T20:00:00.000Z'),
  time_end: new Date('2026-10-06T04:00:00.000Z'),
  role_tag: 'employee',
  location: null,
  status: 'scheduled',
  ...over,
});

const events = () => mockInsertAudit.mock.calls.map((c) => c[0]);
const types = () => events().map((e) => e.eventType);

describe('ShiftService records audit events', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    AuditService.clearListeners();
    mockInsertAudit.mockResolvedValue(1);
  });

  it('records a new shift, with who made it', async () => {
    repo.createShift.mockResolvedValue(row());
    await ShiftService.createShift(
      new Date('2026-10-05T20:00:00Z'),
      new Date('2026-10-06T04:00:00Z'),
      Role.Employee,
      null,
      'mgr-1',
      'co-1',
      MGR,
    );
    expect(events()[0]).toMatchObject({
      eventType: 'shift.created',
      actorId: 'mgr-1',
      shiftId: 41,
      rosterId: 5,
    });
  });

  it('records a shift made without a roster', async () => {
    repo.createShiftNoRoster.mockResolvedValue(row());
    await ShiftService.createShiftNoRoster(
      new Date('2026-10-05T20:00:00Z'),
      new Date('2026-10-06T04:00:00Z'),
      Role.Employee,
      'mgr-1',
      'co-1',
      MGR,
    );
    expect(types()).toEqual(['shift.created']);
  });

  it('records an assignment with who held the shift before', async () => {
    repo.assignShift.mockResolvedValue(row({ employee_id: 'b' }));
    repo.getScheduledShiftsByEmployee.mockResolvedValue([]);
    await ShiftService.assignShift(
      { ...row({ employee_id: 'a' }), id: '41' } as unknown as Shift,
      'b',
      MGR,
    );
    expect(events()[0]).toMatchObject({
      eventType: 'shift.assigned',
      subjectEmployeeId: 'b',
    });
    expect(events()[0].detail).toMatchObject({
      fromEmployeeId: 'a',
      toEmployeeId: 'b',
      source: 'assign',
    });
  });

  it('records an edit from the shift as it was and as it is', async () => {
    repo.getShiftById.mockResolvedValue(row({ employee_id: 'a' }));
    repo.updateShift.mockResolvedValue(
      row({ employee_id: 'a', time_end: new Date('2026-10-06T05:00:00.000Z') }),
    );
    await ShiftService.updateShift(41, {}, MGR);
    expect(types()).toEqual(['shift.updated']);
    expect(events()[0].detail.changes).toEqual([
      {
        field: 'end',
        from: '2026-10-06T04:00:00.000Z',
        to: '2026-10-06T05:00:00.000Z',
      },
    ]);
  });

  it('still updates when the shift cannot be read first, and records nothing', async () => {
    repo.getShiftById.mockRejectedValue(new Error('gone'));
    repo.updateShift.mockResolvedValue(row());
    await expect(ShiftService.updateShift(41, {}, MGR)).resolves.toBeDefined();
    expect(mockInsertAudit).not.toHaveBeenCalled();
  });

  it('records a delete from the snapshot taken before it, and not a failed delete', async () => {
    repo.getShiftById.mockResolvedValue(row({ employee_id: 'a' }));
    repo.deleteShift.mockResolvedValue(undefined);
    await ShiftService.deleteShift('41', undefined, MGR);
    expect(events()[0]).toMatchObject({
      eventType: 'shift.deleted',
      subjectEmployeeId: 'a',
    });
    expect(events()[0].detail).toMatchObject({
      employeeId: 'a',
      roleTag: 'employee',
    });

    mockInsertAudit.mockClear();
    repo.deleteShift.mockRejectedValue(new Error('constraint'));
    await expect(
      ShiftService.deleteShift('41', undefined, MGR),
    ).rejects.toThrow();
    expect(mockInsertAudit).not.toHaveBeenCalled();
  });

  describe('bulk assignment', () => {
    const assignments = [
      { shift_id: 1, employee_id: 'a' },
      { shift_id: 2, employee_id: 'b' },
    ];

    it('records one event per changed shift, as the solver when the solver did it', async () => {
      repo.getShiftAssignees.mockResolvedValue([
        { id: '1', employee_id: null, company_id: 'co-1' },
        { id: '2', employee_id: 'b', company_id: 'co-1' },
      ]);
      repo.updateShiftEmployee.mockResolvedValue(undefined);
      await ShiftService.bulkAssignShifts(assignments, SOLVER_ACTOR);
      // Shift 2 already belonged to b, so only shift 1 changed.
      expect(types()).toEqual(['shift.assigned']);
      expect(events()[0]).toMatchObject({ actorKind: 'solver', shiftId: 1 });
      expect(events()[0].detail).toMatchObject({ source: 'solver' });
    });

    it('is a bulk event when a person did it', async () => {
      repo.getShiftAssignees.mockResolvedValue([
        { id: '1', employee_id: null, company_id: 'co-1' },
      ]);
      repo.updateShiftEmployee.mockResolvedValue(undefined);
      await ShiftService.bulkAssignShifts([assignments[0]], MGR);
      expect(events()[0].detail).toMatchObject({ source: 'bulk' });
    });

    it('records nothing when an update fails', async () => {
      repo.getShiftAssignees.mockResolvedValue([
        { id: '1', employee_id: null, company_id: 'co-1' },
      ]);
      repo.updateShiftEmployee.mockRejectedValue(new Error('boom'));
      await expect(
        ShiftService.bulkAssignShifts([assignments[0]], MGR),
      ).rejects.toThrow(/Failed to bulk assign/);
      expect(mockInsertAudit).not.toHaveBeenCalled();
    });
  });

  describe('trades', () => {
    const trade = {
      id: 't-1',
      company_id: 'co-1',
      posted_shift_id: 10,
      offered_shift_id: 11,
      shift_owner_id: 'owner',
      offering_employee_id: 'offerer',
      owner_review_status: 'accepted',
      manager_review_status: 'pending',
    };

    it('records posting a shift for trade, and withdrawing the post', async () => {
      repo.getShiftWithTradingStatus.mockResolvedValue({
        id: 10,
        is_trading: false,
        company_id: 'co-1',
      });
      await ShiftService.postShift('10', userActor('owner'));
      expect(events()[0]).toMatchObject({
        eventType: 'trade.posted',
        subjectEmployeeId: 'owner',
      });

      mockInsertAudit.mockClear();
      repo.cancelShiftPost.mockResolvedValue({});
      repo.getShiftById.mockResolvedValue(row({ id: '10' }));
      await ShiftService.cancelPostShift('10', 'owner', userActor('owner'));
      expect(types()).toEqual(['trade.post_cancelled']);
    });

    it('records an offer, naming both people and both shifts', async () => {
      repo.checkExistingTradeOffer.mockResolvedValue(null);
      repo.insertTradeOffer.mockResolvedValue(trade);
      await ShiftService.createTradeOffer(
        10,
        11,
        'co-1',
        'owner',
        'offerer',
        'note',
        new Date(),
        userActor('offerer'),
      );
      expect(events()[0]).toMatchObject({
        eventType: 'trade.offered',
        tradeId: 't-1',
        subjectEmployeeId: 'owner',
      });
      expect(events()[0].detail).toMatchObject({
        postedShiftId: 10,
        offeredShiftId: 11,
        offeringEmployeeId: 'offerer',
      });
    });

    it('records the owner’s answer', async () => {
      repo.getTradeOfferWithShiftOwner.mockResolvedValue({
        ...trade,
        owner_review_status: 'pending',
        posted_shift: { employee_id: 'owner' },
      });
      repo.updateTradeOwnerResponse.mockResolvedValue(trade);
      repo.cancelPreviousAcceptedTrades.mockResolvedValue(undefined);
      await ShiftService.ownerRespondToOffer(
        't-1',
        'owner',
        'accepted',
        userActor('owner'),
      );
      await ShiftService.ownerRespondToOffer(
        't-1',
        'owner',
        'rejected',
        userActor('owner'),
      );
      expect(types()).toEqual(['trade.owner_accepted', 'trade.owner_rejected']);
    });

    it('records a manager approving, and rejecting with the reason', async () => {
      repo.getTradeRequestById.mockResolvedValue(trade);
      repo.getShiftById.mockResolvedValue(row());
      repo.getScheduledShiftsByEmployee.mockResolvedValue([]);
      repo.approveTradeRequest.mockResolvedValue(undefined);
      repo.swapShiftEmployees.mockResolvedValue(undefined);
      repo.rejectTradeRequest.mockResolvedValue({});
      await ShiftService.managerRespondToTrade(
        't-1',
        'mgr-1',
        'approve',
        undefined,
        MGR,
      );
      await ShiftService.managerRespondToTrade(
        't-1',
        'mgr-1',
        'reject',
        'Short staffed',
        MGR,
      );
      expect(types()).toEqual(['trade.approved', 'trade.rejected']);
      expect(events()[1].detail).toMatchObject({ reason: 'Short staffed' });
    });

    it('records the offerer cancelling their offer', async () => {
      repo.getTradeRequestById.mockResolvedValue(trade);
      repo.cancelTradeOffer.mockResolvedValue({});
      await ShiftService.cancelTradeOffer(
        't-1',
        'offerer',
        userActor('offerer'),
      );
      expect(types()).toEqual(['trade.offer_cancelled']);
    });
  });

  it('is never the reason a write fails: the shift change stands when the audit write fails', async () => {
    const errorLog = jest.spyOn(logger, 'error').mockImplementation(() => {});
    mockInsertAudit.mockRejectedValue(new Error('audit database down'));
    repo.assignShift.mockResolvedValue(row({ employee_id: 'b' }));
    repo.getScheduledShiftsByEmployee.mockResolvedValue([]);
    const result = await ShiftService.assignShift(
      row({ employee_id: 'a' }) as unknown as Shift,
      'b',
      MGR,
    );
    expect(result).toMatchObject({ employee_id: 'b' });
    expect(errorLog).toHaveBeenCalled();
    errorLog.mockRestore();
  });
});
