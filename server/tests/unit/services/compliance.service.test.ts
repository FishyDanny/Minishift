import {
  ComplianceService,
  type ComplianceContext,
} from '../../../src/services/compliance.service';
import { Shift } from '../../../../shared/types/shift.types';
import { DEFAULT_COMPLIANCE_LIMITS } from '../../../../shared/types/settings.types';

// The rules under test are about thresholds, so these fixtures pin the venue
// to UTC and write every instant with a Z: the arithmetic then reads the same
// wherever the suite runs. Venue-timezone behaviour is covered separately in
// compliance.utils.test.ts, and by the last case here.
const utcVenue: ComplianceContext = {
  ...DEFAULT_COMPLIANCE_LIMITS,
  timezone: 'UTC',
};

describe('ComplianceService', () => {
  it('should return compliant for a valid shift with no previous shifts', () => {
    const newShift = {
      id: '1',
      time_start: '2026-03-24T09:00:00Z',
      time_end: '2026-03-24T17:00:00Z', // 8 hour shift
    } as Shift;

    const result = ComplianceService.checkShiftCompliance(
      [],
      newShift,
      utcVenue,
    );
    expect(result.compliant).toBe(true);
    expect(result.warnings.length).toBe(0);
  });

  it('should flag non-compliant when daily hours exceed 12', () => {
    const existingShifts = [
      {
        id: '1',
        time_start: '2026-03-24T08:00:00Z',
        time_end: '2026-03-24T16:00:00Z', // 8 hours
      } as Shift,
    ];
    const newShift = {
      id: '2',
      time_start: '2026-03-24T17:00:00Z',
      time_end: '2026-03-24T22:00:00Z', // 5 hours. Total: 13 > 12.
    } as Shift;

    const result = ComplianceService.checkShiftCompliance(
      existingShifts,
      newShift,
      utcVenue,
    );
    expect(result.compliant).toBe(false);
    expect(result.warnings[0]).toContain('daily cap will exceed 12 hrs');
  });

  it('should flag non-compliant when less than 10 hours rest between shifts on consecutive days', () => {
    const existingShifts = [
      {
        id: '1',
        time_start: '2026-03-23T14:00:00Z',
        time_end: '2026-03-23T23:00:00Z', // 9 hours
      } as Shift,
    ];
    const newShift = {
      id: '2',
      time_start: '2026-03-24T07:00:00Z',
      time_end: '2026-03-24T15:00:00Z', // 8 hours (Only 8 hours rest between 23:00 and 07:00)
    } as Shift;

    const result = ComplianceService.checkShiftCompliance(
      existingShifts,
      newShift,
      utcVenue,
    );
    expect(result.compliant).toBe(false);
    expect(result.warnings).toContain(
      'Non-compliant: less than 10 hrs between shift on previous day.',
    );
  });

  // The marketing site sells these limits as configurable, so the check has to
  // use the company's numbers and the warning has to quote them back. A venue
  // on an 8-hour cap being told it breached a 12-hour one is worse than useless.
  it('applies the company thresholds and quotes them in the warning', () => {
    const existingShifts = [
      {
        id: '1',
        time_start: '2026-03-24T08:00:00Z',
        time_end: '2026-03-24T13:00:00Z', // 5 hours
      } as Shift,
    ];
    const newShift = {
      id: '2',
      time_start: '2026-03-24T14:00:00Z',
      time_end: '2026-03-24T18:00:00Z', // 4 hours. Total: 9, over an 8-hour cap.
    } as Shift;

    const result = ComplianceService.checkShiftCompliance(
      existingShifts,
      newShift,
      { ...utcVenue, maxDailyHours: 8 },
    );
    expect(result.compliant).toBe(false);
    expect(result.warnings[0]).toContain('daily cap will exceed 8 hrs');
  });

  // Same two shifts, same instants: they are one Sydney day and two UTC days,
  // so the daily cap applies for a Sydney venue and the rest rule for a UTC one.
  it('uses the venue timezone to decide where the day ends', () => {
    const existingShifts = [
      {
        id: '1',
        time_start: '2026-03-23T14:00:00Z', // Sydney Mar 24 01:00
        time_end: '2026-03-23T21:00:00Z', // 7 hours
      } as Shift,
    ];
    const newShift = {
      id: '2',
      time_start: '2026-03-24T04:00:00Z', // Sydney Mar 24 15:00
      time_end: '2026-03-24T10:00:00Z', // 6 hours. Sydney total: 13 > 12.
    } as Shift;

    const sydney = ComplianceService.checkShiftCompliance(
      existingShifts,
      newShift,
      { ...utcVenue, timezone: 'Australia/Sydney' },
    );
    expect(sydney.warnings).toContain(
      'Non-compliant: if new shift is added, daily cap will exceed 12 hrs.',
    );

    // In UTC the two shifts fall on Mar 23 and Mar 24, so no daily cap is
    // breached -- but the 7-hour gap between them now spans days and breaches
    // the 10-hour rest rule instead.
    const utc = ComplianceService.checkShiftCompliance(
      existingShifts,
      newShift,
      utcVenue,
    );
    expect(utc.warnings).toEqual([
      'Non-compliant: less than 10 hrs between shift on previous day.',
    ]);
  });
});
