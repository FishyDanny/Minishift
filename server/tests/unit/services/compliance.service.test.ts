import { ComplianceService } from '../../../src/services/compliance.service';
import { Shift } from '../../../../shared/types/shift.types';

describe('ComplianceService', () => {
  it('should return compliant for a valid shift with no previous shifts', () => {
    const newShift = {
      id: '1',
      time_start: '2026-03-24T09:00:00',
      time_end: '2026-03-24T17:00:00', // 8 hour shift
    } as Shift;

    const result = ComplianceService.checkShiftCompliance([], newShift);
    expect(result.compliant).toBe(true);
    expect(result.warnings.length).toBe(0);
  });

  it('should flag non-compliant when daily hours exceed 12', () => {
    const existingShifts = [
      {
        id: '1',
        time_start: '2026-03-24T08:00:00',
        time_end: '2026-03-24T16:00:00', // 8 hours
      } as Shift,
    ];
    const newShift = {
      id: '2',
      time_start: '2026-03-24T17:00:00',
      time_end: '2026-03-24T22:00:00', // 5 hours. Total: 13 > 12.
    } as Shift;

    const result = ComplianceService.checkShiftCompliance(
      existingShifts,
      newShift,
    );
    expect(result.compliant).toBe(false);
    expect(result.warnings[0]).toContain('daily cap will exceed 12 hrs');
  });

  it('should flag non-compliant when less than 10 hours rest between shifts on consecutive days', () => {
    const existingShifts = [
      {
        id: '1',
        time_start: '2026-03-23T14:00:00',
        time_end: '2026-03-23T23:00:00', // 9 hours
      } as Shift,
    ];
    const newShift = {
      id: '2',
      time_start: '2026-03-24T07:00:00',
      time_end: '2026-03-24T15:00:00', // 8 hours (Only 8 hours rest between 23:00 and 07:00)
    } as Shift;

    const result = ComplianceService.checkShiftCompliance(
      existingShifts,
      newShift,
    );
    expect(result.compliant).toBe(false);
    expect(result.warnings).toContain(
      'Non-compliant: less than 10 hrs between shift on previous day.',
    );
  });
});
