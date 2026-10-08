const mockInsert = jest.fn();
const mockLabels = jest.fn();
jest.mock('../../../src/data-access/audit.repository', () => ({
  insertAuditEvent: (...a: unknown[]) => mockInsert(...a),
  getProfileLabels: (...a: unknown[]) => mockLabels(...a),
}));

const mockGetShiftById = jest.fn();
jest.mock('../../../src/data-access/shift.repository', () => ({
  getShiftById: (...a: unknown[]) => mockGetShiftById(...a),
}));

import { AuditService } from '../../../src/services/audit.service';
import { logger } from '../../../src/utils/logger';
import { SOLVER_ACTOR, userActor } from '../../../src/utils/audit-actor';
import type { ShiftSnapshot } from '../../../src/utils/shift-diff';

const snap = (over: Partial<ShiftSnapshot> = {}): ShiftSnapshot => ({
  id: 41,
  companyId: 'co-1',
  employeeId: null,
  start: '2026-10-05T20:00:00.000Z',
  end: '2026-10-06T04:00:00.000Z',
  roleTag: 'employee',
  location: null,
  status: 'scheduled',
  ...over,
});

const stored = () => mockInsert.mock.calls.map((c) => c[0]);

describe('AuditService.record', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    AuditService.clearListeners();
    mockInsert.mockResolvedValue(7);
    mockLabels.mockResolvedValue(
      new Map([
        ['mgr-1', 'Dana Owner'],
        ['emp-1', 'Sara Kaur'],
      ]),
    );
  });

  it('stores who did it and who it is about, with names copied onto the row', async () => {
    await AuditService.record({
      companyId: 'co-1',
      type: 'shift.assigned',
      actor: userActor('mgr-1'),
      shiftId: 41,
      subjectEmployeeId: 'emp-1',
      detail: { fromEmployeeId: null, toEmployeeId: 'emp-1' },
    });
    expect(stored()[0]).toMatchObject({
      companyId: 'co-1',
      eventType: 'shift.assigned',
      actorKind: 'user',
      actorId: 'mgr-1',
      actorLabel: 'Dana Owner',
      subjectEmployeeId: 'emp-1',
      subjectLabel: 'Sara Kaur',
      shiftId: 41,
    });
    expect(stored()[0].detail).toMatchObject({ toLabel: 'Sara Kaur' });
  });

  it('records a person with no profile as Unknown, not as a failure', async () => {
    mockLabels.mockResolvedValue(new Map());
    await AuditService.record({
      companyId: 'co-1',
      type: 'shift.deleted',
      actor: userActor('gone'),
    });
    expect(stored()[0].actorLabel).toBe('Unknown');
  });

  it('labels the auto-scheduler, an API key and the system', async () => {
    await AuditService.record({
      companyId: 'co-1',
      type: 'shift.assigned',
      actor: SOLVER_ACTOR,
    });
    await AuditService.record({
      companyId: 'co-1',
      type: 'shift.assigned',
      actor: { kind: 'api_key', profileId: null, apiKeyId: 'abcdef1234567890' },
    });
    await AuditService.record({
      companyId: 'co-1',
      type: 'shift.assigned',
      actor: null,
    });
    expect(stored().map((r) => [r.actorKind, r.actorLabel])).toEqual([
      ['solver', 'Auto-scheduler'],
      ['api_key', 'API key abcdef12'],
      ['system', 'System'],
    ]);
  });

  it('runs each listener after the row is stored, and passes it the id', async () => {
    const seen: number[] = [];
    AuditService.onRecorded(async (e) => {
      expect(mockInsert).toHaveBeenCalledTimes(1);
      seen.push(e.id);
    });
    await AuditService.record({
      companyId: 'co-1',
      type: 'bid.placed',
      actor: userActor('emp-1'),
    });
    expect(seen).toEqual([7]);
  });

  it('never throws when the database fails, and logs it', async () => {
    const errorLog = jest.spyOn(logger, 'error').mockImplementation(() => {});
    mockInsert.mockRejectedValue(new Error('connection lost'));
    await expect(
      AuditService.record({
        companyId: 'co-1',
        type: 'shift.created',
        actor: userActor('mgr-1'),
      }),
    ).resolves.toBeUndefined();
    expect(errorLog).toHaveBeenCalled();
    errorLog.mockRestore();
  });

  it('keeps going when a listener fails, so one listener cannot break another', async () => {
    const errorLog = jest.spyOn(logger, 'error').mockImplementation(() => {});
    const second = jest.fn(async () => undefined);
    AuditService.onRecorded(async () => {
      throw new Error('listener bug');
    });
    AuditService.onRecorded(second);
    await AuditService.record({
      companyId: 'co-1',
      type: 'shift.created',
      actor: null,
    });
    expect(second).toHaveBeenCalled();
    errorLog.mockRestore();
  });
});

describe('AuditService.recordShiftEdit', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    AuditService.clearListeners();
    mockInsert.mockResolvedValue(1);
    mockLabels.mockResolvedValue(new Map());
  });

  const types = () => stored().map((r) => r.eventType);

  it('records an assignment, with who had it before', async () => {
    await AuditService.recordShiftEdit(
      snap({ employeeId: 'a' }),
      snap({ employeeId: 'b' }),
      userActor('mgr-1'),
    );
    expect(types()).toEqual(['shift.assigned']);
    expect(stored()[0].detail).toMatchObject({
      fromEmployeeId: 'a',
      toEmployeeId: 'b',
    });
  });

  it('records clearing the assignee as an unassign about the person who lost it', async () => {
    await AuditService.recordShiftEdit(
      snap({ employeeId: 'a' }),
      snap({ employeeId: null }),
      null,
    );
    expect(types()).toEqual(['shift.unassigned']);
    expect(stored()[0].subjectEmployeeId).toBe('a');
  });

  it('records a time change as one update that lists each field', async () => {
    await AuditService.recordShiftEdit(
      snap({ employeeId: 'a' }),
      snap({ employeeId: 'a', end: '2026-10-06T05:00:00.000Z' }),
      null,
    );
    expect(types()).toEqual(['shift.updated']);
    expect(stored()[0].detail.changes).toEqual([
      {
        field: 'end',
        from: '2026-10-06T04:00:00.000Z',
        to: '2026-10-06T05:00:00.000Z',
      },
    ]);
  });

  it('records a cancellation once, not as an update as well', async () => {
    await AuditService.recordShiftEdit(
      snap({ employeeId: 'a' }),
      snap({ employeeId: 'a', status: 'cancelled' }),
      null,
    );
    expect(types()).toEqual(['shift.cancelled']);
  });

  it('records a reassignment and a time change as two events', async () => {
    await AuditService.recordShiftEdit(
      snap({ employeeId: 'a' }),
      snap({ employeeId: 'b', roleTag: 'team_leader' }),
      null,
    );
    expect(types()).toEqual(['shift.assigned', 'shift.updated']);
  });

  it('records nothing when nothing changed', async () => {
    await AuditService.recordShiftEdit(snap(), snap(), null);
    expect(mockInsert).not.toHaveBeenCalled();
  });
});

describe('AuditService.shiftSnapshot', () => {
  it('reads a shift as a snapshot with ISO times', async () => {
    mockGetShiftById.mockResolvedValue({
      id: '41',
      company_id: 'co-1',
      employee_id: 'a',
      time_start: new Date('2026-10-05T20:00:00.000Z'),
      time_end: '2026-10-06T04:00:00.000Z',
      role_tag: 'employee',
      location: '',
      status: 'scheduled',
    });
    expect(await AuditService.shiftSnapshot(41)).toEqual({
      id: '41',
      companyId: 'co-1',
      employeeId: 'a',
      start: '2026-10-05T20:00:00.000Z',
      end: '2026-10-06T04:00:00.000Z',
      roleTag: 'employee',
      location: null,
      status: 'scheduled',
    });
  });

  it('is null, not an error, when the shift cannot be read', async () => {
    mockGetShiftById.mockRejectedValue(new Error('Shift with id 9 not found'));
    expect(await AuditService.shiftSnapshot(9)).toBeNull();
  });
});
