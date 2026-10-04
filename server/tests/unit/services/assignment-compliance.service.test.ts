import { AssignmentComplianceService } from '../../../src/services/assignment-compliance.service';
import type { ComplianceContext } from '../../../src/services/compliance.service';
import * as shiftRepository from '../../../src/data-access/shift.repository';
import { DEFAULT_COMPLIANCE_LIMITS } from '../../../../shared/types/settings.types';
import type { Shift } from '../../../../shared/types/shift.types';

// The rules themselves are ComplianceService's and are tested there. These
// tests are about which shifts make up "the roster" each write is judged
// against; the real check runs on top.
jest.mock('../../../src/data-access/shift.repository');

const venue: ComplianceContext = {
  ...DEFAULT_COMPLIANCE_LIMITS,
  timezone: 'Australia/Sydney',
};

/** An instant in Sydney during June 2026 (AEST, UTC+10). */
const aest = (day: string, time: string): Date =>
  new Date(`2026-06-${day}T${time}:00+10:00`);

const shift = (
  id: string,
  start: Date,
  end: Date,
  employeeId = 'alice',
): Shift => ({
  id,
  employee_id: employeeId,
  company_id: 'venue',
  time_start: start,
  time_end: end,
  location: 'Floor',
  role_tag: 'employee',
  status: 'scheduled',
  created_at: aest('01', '00:00'),
  is_trading: false,
});

const givenRoster = (shifts: Shift[]) =>
  (shiftRepository.getScheduledShiftsByEmployee as jest.Mock).mockResolvedValue(
    shifts,
  );

describe('AssignmentComplianceService', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe('check', () => {
    it('finds the nearest earlier shift even when the rows come back out of order', async () => {
      // Monday's late shift ends 7 hours before Tuesday 06:00; Sunday's does not.
      givenRoster([
        shift('1', aest('15', '14:00'), aest('15', '23:00')),
        shift('2', aest('14', '09:00'), aest('14', '17:00')),
      ]);

      const result = await AssignmentComplianceService.check(
        {
          shift: shift('3', aest('16', '06:00'), aest('16', '14:00')),
          employeeId: 'alice',
        },
        venue,
      );

      expect(result.compliant).toBe(false);
      expect(result.warnings).toEqual([
        expect.stringMatching(/less than 10 hrs/),
      ]);
    });

    it('does not count the shift being checked against itself', async () => {
      // Seven hours, already on her roster: counted twice it would be 14.
      const own = shift('1', aest('17', '06:00'), aest('17', '13:00'));
      givenRoster([own]);

      const result = await AssignmentComplianceService.check(
        {
          shift: {
            ...own,
            time_start: aest('17', '07:00'),
            time_end: aest('17', '14:00'),
          },
          employeeId: 'alice',
        },
        venue,
      );

      expect(result).toEqual({ compliant: true, warnings: [] });
    });

    it('leaves out a shift the same change takes away', async () => {
      const givenAway = shift('1', aest('17', '06:00'), aest('17', '13:00'));
      givenRoster([givenAway]);
      const taken = shift('2', aest('17', '15:00'), aest('17', '22:00'), 'bob');

      const kept = await AssignmentComplianceService.check(
        { shift: taken, employeeId: 'alice' },
        venue,
      );
      const swapped = await AssignmentComplianceService.check(
        { shift: taken, employeeId: 'alice' },
        venue,
        { releasing: [1] },
      );

      expect(kept.compliant).toBe(false);
      expect(swapped.compliant).toBe(true);
    });
  });

  describe('checkBatch', () => {
    it('counts earlier passing items, so the passing set is compliant on its own', async () => {
      givenRoster([]);
      const morning = shift('1', aest('17', '06:00'), aest('17', '13:00'));
      const evening = shift('2', aest('17', '15:00'), aest('17', '22:00'));
      const nextDay = shift('3', aest('18', '09:00'), aest('18', '17:00'));

      const results = await AssignmentComplianceService.checkBatch(
        [
          { shift: morning, employeeId: 'alice' },
          { shift: evening, employeeId: 'alice' },
          { shift: nextDay, employeeId: 'alice' },
        ],
        venue,
      );

      expect(results.map((r) => r.compliant)).toEqual([true, false, true]);
      expect(results[1].warnings).toEqual([
        expect.stringMatching(/daily cap will exceed 12 hrs/),
      ]);
    });

    it('does not hold a failed item against the ones after it', async () => {
      // Late Monday makes a Tuesday 06:00 start fail; the late Tuesday shift
      // would breach the daily cap only if the failed early one were counted.
      givenRoster([shift('9', aest('15', '14:00'), aest('15', '23:00'))]);

      const results = await AssignmentComplianceService.checkBatch(
        [
          {
            shift: shift('1', aest('16', '06:00'), aest('16', '13:00')),
            employeeId: 'alice',
          },
          {
            shift: shift('2', aest('16', '14:00'), aest('16', '21:00')),
            employeeId: 'alice',
          },
        ],
        venue,
      );

      expect(results.map((r) => r.compliant)).toEqual([false, true]);
    });

    it('reads each person’s roster once and keeps people apart', async () => {
      (shiftRepository.getScheduledShiftsByEmployee as jest.Mock)
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);
      const morning = shift('1', aest('17', '06:00'), aest('17', '13:00'));
      const evening = shift('2', aest('17', '15:00'), aest('17', '22:00'));

      const results = await AssignmentComplianceService.checkBatch(
        [
          { shift: morning, employeeId: 'alice' },
          { shift: evening, employeeId: 'bob' },
          {
            shift: shift('3', aest('18', '09:00'), aest('18', '17:00')),
            employeeId: 'alice',
          },
        ],
        venue,
      );

      expect(results.map((r) => r.compliant)).toEqual([true, true, true]);
      expect(
        shiftRepository.getScheduledShiftsByEmployee,
      ).toHaveBeenCalledTimes(2);
    });
  });

  describe('checkTrade', () => {
    it('checks the owner taking the offered shift and the offerer taking the posted one', async () => {
      const posted = shift(
        '1',
        aest('16', '06:00'),
        aest('16', '14:00'),
        'alice',
      );
      const offered = shift(
        '2',
        aest('18', '09:00'),
        aest('18', '17:00'),
        'bob',
      );
      (
        shiftRepository.getScheduledShiftsByEmployee as jest.Mock
      ).mockImplementation(async (employeeId: string) =>
        employeeId === 'alice'
          ? [posted]
          : // Bob also finishes at 23:00 the night before the posted shift.
            [
              offered,
              shift('3', aest('15', '14:00'), aest('15', '23:00'), 'bob'),
            ],
      );

      const result = await AssignmentComplianceService.checkTrade(
        {
          postedShift: posted,
          offeredShift: offered,
          shiftOwnerId: 'alice',
          offeringEmployeeId: 'bob',
        },
        venue,
      );

      expect(result.owner).toEqual({ compliant: true, warnings: [] });
      expect(result.offerer.compliant).toBe(false);
      expect(result.offerer.warnings).toEqual([
        expect.stringMatching(/less than 10 hrs/),
      ]);
    });
  });
});
