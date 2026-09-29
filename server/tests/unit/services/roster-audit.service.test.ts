import {
  ComplianceService,
  type ComplianceContext,
} from '../../../src/services/compliance.service';
import { Shift } from '../../../../shared/types/shift.types';
import { DEFAULT_COMPLIANCE_LIMITS } from '../../../../shared/types/settings.types';

// As in compliance.service.test.ts: pin the venue to UTC and write every
// instant with a Z, so the threshold arithmetic reads the same wherever the
// suite runs. The venue-timezone case at the end is the exception, and is the
// reason auditShifts takes a timezone at all.
const utcVenue: ComplianceContext = {
  ...DEFAULT_COMPLIANCE_LIMITS,
  timezone: 'UTC',
};

const shift = (
  id: string,
  employeeId: string | null,
  start: string,
  end: string,
  firstName = 'Sara',
  lastName = 'Kaur',
): Shift =>
  ({
    id,
    employee_id: employeeId,
    time_start: start,
    time_end: end,
    employee: employeeId
      ? { first_name: firstName, last_name: lastName }
      : undefined,
  }) as Shift;

describe('ComplianceService.auditShifts', () => {
  it('reports an empty week as clean', () => {
    const audit = ComplianceService.auditShifts([], utcVenue);

    expect(audit.totalShifts).toBe(0);
    expect(audit.assignedShifts).toBe(0);
    expect(audit.unassignedShifts).toBe(0);
    expect(audit.totalHours).toBe(0);
    expect(audit.violations).toEqual([]);
  });

  it('counts unassigned shifts without treating them as breaches', () => {
    // Three unassigned shifts on one day is 15 hours, over the 12h cap -- but
    // there is nobody to over-roster, so it is a coverage gap and not a
    // compliance breach. Getting this wrong would put a scary red warning on
    // every freshly built week before the scheduler has run.
    const audit = ComplianceService.auditShifts(
      [
        shift('1', null, '2026-03-24T06:00:00Z', '2026-03-24T11:00:00Z'),
        shift('2', null, '2026-03-24T11:00:00Z', '2026-03-24T16:00:00Z'),
        shift('3', null, '2026-03-24T16:00:00Z', '2026-03-24T21:00:00Z'),
      ],
      utcVenue,
    );

    expect(audit.totalShifts).toBe(3);
    expect(audit.assignedShifts).toBe(0);
    expect(audit.unassignedShifts).toBe(3);
    expect(audit.totalHours).toBe(15);
    expect(audit.staffCount).toBe(0);
    expect(audit.violations).toEqual([]);
  });

  it('flags one employee over the daily maximum', () => {
    const audit = ComplianceService.auditShifts(
      [
        shift('1', 'emp-1', '2026-03-24T06:00:00Z', '2026-03-24T13:00:00Z'), // 7h
        shift('2', 'emp-1', '2026-03-24T14:00:00Z', '2026-03-24T20:00:00Z'), // 6h
      ],
      utcVenue,
    );

    expect(audit.violations).toHaveLength(1);
    expect(audit.violations[0].rule).toBe('daily');
    expect(audit.violations[0].employeeId).toBe('emp-1');
    expect(audit.violations[0].detail).toContain('13h');
    expect(audit.violations[0].detail).toContain('Sara Kaur');
  });

  it('does not flag two shifts in one day that stay under the cap', () => {
    const audit = ComplianceService.auditShifts(
      [
        shift('1', 'emp-1', '2026-03-24T06:00:00Z', '2026-03-24T11:00:00Z'), // 5h
        shift('2', 'emp-1', '2026-03-24T16:00:00Z', '2026-03-24T21:00:00Z'), // 5h
      ],
      utcVenue,
    );

    // A split shift with only five hours between halves is not a rest breach:
    // the rest rule is about consecutive *days*.
    expect(audit.violations).toEqual([]);
    expect(audit.totalHours).toBe(10);
  });

  it('flags a close-then-open across two days as a rest breach', () => {
    const audit = ComplianceService.auditShifts(
      [
        shift('1', 'emp-1', '2026-03-24T16:00:00Z', '2026-03-24T21:00:00Z'),
        shift('2', 'emp-1', '2026-03-25T06:00:00Z', '2026-03-25T11:00:00Z'),
      ],
      utcVenue,
    );

    expect(audit.violations).toHaveLength(1);
    expect(audit.violations[0].rule).toBe('rest');
    expect(audit.violations[0].detail).toContain('9h');
  });

  it('accepts exactly the minimum rest', () => {
    // 21:00 to 07:00 is 10 hours: the limit is a minimum, not a strict
    // inequality, so this must pass.
    const audit = ComplianceService.auditShifts(
      [
        shift('1', 'emp-1', '2026-03-24T16:00:00Z', '2026-03-24T21:00:00Z'),
        shift('2', 'emp-1', '2026-03-25T07:00:00Z', '2026-03-25T12:00:00Z'),
      ],
      utcVenue,
    );

    expect(audit.violations).toEqual([]);
  });

  it('keeps each employee separate', () => {
    // Two people closing and opening around each other is exactly how a real
    // roster covers a venue. Auditing the week as one flat list rather than
    // per employee would invent a rest breach here.
    const audit = ComplianceService.auditShifts(
      [
        shift('1', 'emp-1', '2026-03-24T16:00:00Z', '2026-03-24T21:00:00Z'),
        shift(
          '2',
          'emp-2',
          '2026-03-25T06:00:00Z',
          '2026-03-25T11:00:00Z',
          'Mia',
          'Rossi',
        ),
      ],
      utcVenue,
    );

    expect(audit.violations).toEqual([]);
    expect(audit.staffCount).toBe(2);
  });

  it('judges the day by the venue clock, not the server one', () => {
    // Sydney is UTC+11 in March. These two shifts are 16:00-21:00 on Tue 24th
    // and 06:00-10:00 on Wed 25th on the venue's clock -- a close followed by
    // an open, nine hours apart, which breaches the 10h rest period.
    //
    // Read in UTC they both fall on the 24th, so they look like one split day
    // and the rest rule never applies. The backend container runs in UTC, so
    // without the venue timezone this breach is invisible. That is the whole
    // reason auditShifts takes one.
    const shifts = [
      shift('1', 'emp-1', '2026-03-24T05:00:00Z', '2026-03-24T10:00:00Z'),
      shift('2', 'emp-1', '2026-03-24T19:00:00Z', '2026-03-24T23:00:00Z'),
    ];

    const sydney: ComplianceContext = {
      ...DEFAULT_COMPLIANCE_LIMITS,
      timezone: 'Australia/Sydney',
    };

    const atVenue = ComplianceService.auditShifts(shifts, sydney);
    expect(atVenue.violations).toHaveLength(1);
    expect(atVenue.violations[0].rule).toBe('rest');
    expect(atVenue.violations[0].detail).toContain('9h');

    // The same shifts, read on the server's clock: no breach found.
    expect(ComplianceService.auditShifts(shifts, utcVenue).violations).toEqual(
      [],
    );
  });
});
