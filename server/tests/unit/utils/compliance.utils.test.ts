import {
  isSameDay,
  isSameMonth,
  getShiftLength,
  getRestLength,
} from '../../../src/utils/compliance.utils';
import { createTestShift } from '../../helpers/factories';

// Every instant below is written in UTC and every expectation is what a
// Sydney venue sees, which is the point: these helpers must give the same
// answer whether the backend container runs in Australia or, as it does in
// production and in CI, in UTC.
const VENUE_TZ = 'Australia/Sydney';

describe('compliance.utils', () => {
  describe('isSameDay', () => {
    it('should return true when shifts are on the same day in local timezone', () => {
      const shift1 = createTestShift({
        time_start: '2025-11-15T00:00:00Z',
        time_end: '2025-11-15T04:00:00Z',
      });

      const shift2 = createTestShift({
        time_start: '2025-11-15T08:00:00Z',
        time_end: '2025-11-15T12:00:00Z',
      });

      expect(isSameDay(shift1, shift2, VENUE_TZ)).toBe(true);
    });

    it('should return true when shifts start at different times on the same local day', () => {
      const shift1 = createTestShift({
        time_start: '2025-11-14T14:00:00Z',
        time_end: '2025-11-14T22:00:00Z',
      });

      const shift2 = createTestShift({
        time_start: '2025-11-15T08:00:00Z',
        time_end: '2025-11-15T12:00:00Z',
      });

      expect(isSameDay(shift1, shift2, VENUE_TZ)).toBe(true);
    });

    it('should return false when shifts are on different days', () => {
      const shift1 = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T17:00:00Z'),
      });

      const shift2 = createTestShift({
        time_start: new Date('2025-11-16T09:00:00Z'),
        time_end: new Date('2025-11-16T17:00:00Z'),
      });

      expect(isSameDay(shift1, shift2, VENUE_TZ)).toBe(false);
    });

    it('should return false when shifts are in different months', () => {
      const shift1 = createTestShift({
        time_start: new Date('2025-11-30T09:00:00Z'),
        time_end: new Date('2025-11-30T17:00:00Z'),
      });

      const shift2 = createTestShift({
        time_start: new Date('2025-12-01T09:00:00Z'),
        time_end: new Date('2025-12-01T17:00:00Z'),
      });

      expect(isSameDay(shift1, shift2, VENUE_TZ)).toBe(false);
    });

    it('should return false when shifts are in different years', () => {
      const shift1 = createTestShift({
        time_start: new Date('2025-12-31T09:00:00Z'),
        time_end: new Date('2025-12-31T17:00:00Z'),
      });

      const shift2 = createTestShift({
        time_start: new Date('2026-01-01T09:00:00Z'),
        time_end: new Date('2026-01-01T17:00:00Z'),
      });

      expect(isSameDay(shift1, shift2, VENUE_TZ)).toBe(false);
    });

    it('should use local timezone for comparison', () => {
      const shift1 = createTestShift({
        time_start: '2025-11-15T10:00:00Z', // Nov 15 21:00 local
        time_end: '2025-11-15T16:00:00Z',
      });

      const shift2 = createTestShift({
        time_start: '2025-11-15T14:00:00Z', // Nov 16 01:00 local
        time_end: '2025-11-16T04:00:00Z',
      });

      // These are on different days in local time
      expect(isSameDay(shift1, shift2, VENUE_TZ)).toBe(false);
    });

    it('should handle shifts that span across UTC midnight but are same local day', () => {
      const shift1 = createTestShift({
        time_start: '2025-11-14T22:00:00Z', // Nov 15 09:00 local (AEDT)
        time_end: '2025-11-15T06:00:00Z', // Nov 15 17:00 local
      });

      const shift2 = createTestShift({
        time_start: '2025-11-14T14:00:00Z', // Nov 15 01:00 local (AEDT)
        time_end: '2025-11-15T02:00:00Z', // Nov 15 13:00 local
      });

      // Both shifts are on Nov 15 in local time
      expect(isSameDay(shift1, shift2, VENUE_TZ)).toBe(true);
    });

    // The daily cap is a rule about the venue's day, so the same two instants
    // have to land on different days for a Perth venue and the same day for a
    // Sydney one. Reading the server's clock instead of the venue's would give
    // one answer for both.
    it('answers per venue timezone, not per server timezone', () => {
      const shift1 = createTestShift({
        time_start: '2025-11-14T14:00:00Z', // Sydney Nov 15 01:00, Perth Nov 14 22:00
        time_end: '2025-11-14T18:00:00Z',
      });

      const shift2 = createTestShift({
        time_start: '2025-11-14T22:00:00Z', // Sydney Nov 15 09:00, Perth Nov 15 06:00
        time_end: '2025-11-15T02:00:00Z',
      });

      expect(isSameDay(shift1, shift2, 'Australia/Sydney')).toBe(true);
      expect(isSameDay(shift1, shift2, 'Australia/Perth')).toBe(false);
    });

    // An unknown zone must not silently fall back to the server's clock, which
    // is the failure mode these helpers exist to remove.
    it('falls back to UTC for an unrecognised timezone', () => {
      const shift1 = createTestShift({
        time_start: '2025-11-14T22:00:00Z', // Nov 14 in UTC, Nov 15 in Sydney
        time_end: '2025-11-15T02:00:00Z',
      });

      const shift2 = createTestShift({
        time_start: '2025-11-14T10:00:00Z',
        time_end: '2025-11-14T18:00:00Z',
      });

      expect(isSameDay(shift1, shift2, 'Not/AZone')).toBe(true);
      expect(isSameDay(shift1, shift2, 'Australia/Sydney')).toBe(false);
    });
  });

  describe('isSameMonth', () => {
    it('should return true when shifts are in the same month and year', () => {
      const shift1 = createTestShift({
        time_start: new Date('2025-11-01T09:00:00Z'),
        time_end: new Date('2025-11-01T17:00:00Z'),
      });

      const shift2 = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T17:00:00Z'),
      });

      expect(isSameMonth(shift1, shift2, VENUE_TZ)).toBe(true);
    });

    it('should return true when shifts are at start and end of same month in local time', () => {
      const shift1 = createTestShift({
        time_start: '2025-10-31T14:00:00Z', // Nov 1 01:00 local (AEDT)
        time_end: '2025-11-01T08:00:00Z',
      });

      const shift2 = createTestShift({
        time_start: '2025-11-29T14:00:00Z', // Nov 30 01:00 local (AEDT)
        time_end: '2025-11-30T02:00:00Z',
      });

      expect(isSameMonth(shift1, shift2, VENUE_TZ)).toBe(true);
    });

    it('should return false when shifts are in different months of same year', () => {
      const shift1 = createTestShift({
        time_start: new Date('2025-11-30T09:00:00Z'),
        time_end: new Date('2025-11-30T17:00:00Z'),
      });

      const shift2 = createTestShift({
        time_start: new Date('2025-12-01T09:00:00Z'),
        time_end: new Date('2025-12-01T17:00:00Z'),
      });

      expect(isSameMonth(shift1, shift2, VENUE_TZ)).toBe(false);
    });

    it('should return false when shifts are in different years', () => {
      const shift1 = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T17:00:00Z'),
      });

      const shift2 = createTestShift({
        time_start: new Date('2026-11-15T09:00:00Z'),
        time_end: new Date('2026-11-15T17:00:00Z'),
      });

      expect(isSameMonth(shift1, shift2, VENUE_TZ)).toBe(false);
    });

    it('should return false when shifts are in same month but different years', () => {
      const shift1 = createTestShift({
        time_start: new Date('2025-12-31T09:00:00Z'),
        time_end: new Date('2025-12-31T17:00:00Z'),
      });

      const shift2 = createTestShift({
        time_start: new Date('2026-12-01T09:00:00Z'),
        time_end: new Date('2026-12-01T17:00:00Z'),
      });

      expect(isSameMonth(shift1, shift2, VENUE_TZ)).toBe(false);
    });

    it('should handle February in leap year', () => {
      const shift1 = createTestShift({
        time_start: new Date('2024-02-01T09:00:00Z'),
        time_end: new Date('2024-02-01T17:00:00Z'),
      });

      const shift2 = createTestShift({
        time_start: new Date('2024-02-29T09:00:00Z'),
        time_end: new Date('2024-02-29T17:00:00Z'),
      });

      expect(isSameMonth(shift1, shift2, VENUE_TZ)).toBe(true);
    });
  });

  describe('getShiftLength', () => {
    it('should calculate shift length for an 8-hour shift', () => {
      const shift = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T17:00:00Z'),
      });

      expect(getShiftLength(shift)).toBe(8);
    });

    it('should calculate shift length for a 4-hour shift', () => {
      const shift = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T13:00:00Z'),
      });

      expect(getShiftLength(shift)).toBe(4);
    });

    it('should calculate shift length for a 12-hour shift', () => {
      const shift = createTestShift({
        time_start: new Date('2025-11-15T08:00:00Z'),
        time_end: new Date('2025-11-15T20:00:00Z'),
      });

      expect(getShiftLength(shift)).toBe(12);
    });

    it('should calculate shift length for overnight shift', () => {
      const shift = createTestShift({
        time_start: new Date('2025-11-15T22:00:00Z'),
        time_end: new Date('2025-11-16T06:00:00Z'),
      });

      expect(getShiftLength(shift)).toBe(8);
    });

    it('should calculate shift length for a half-hour shift', () => {
      const shift = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T09:30:00Z'),
      });

      expect(getShiftLength(shift)).toBe(0.5);
    });

    it('should calculate shift length for a 15-minute shift', () => {
      const shift = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T09:15:00Z'),
      });

      expect(getShiftLength(shift)).toBe(0.25);
    });

    it('should calculate shift length for a 24-hour shift', () => {
      const shift = createTestShift({
        time_start: new Date('2025-11-15T00:00:00Z'),
        time_end: new Date('2025-11-16T00:00:00Z'),
      });

      expect(getShiftLength(shift)).toBe(24);
    });

    it('should handle shifts with precise timestamps', () => {
      const shift = createTestShift({
        time_start: new Date('2025-11-15T09:15:30Z'),
        time_end: new Date('2025-11-15T17:45:30Z'),
      });

      expect(getShiftLength(shift)).toBe(8.5);
    });

    it('should return 0 for a zero-length shift', () => {
      const shift = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T09:00:00Z'),
      });

      expect(getShiftLength(shift)).toBe(0);
    });

    it('should handle shifts with seconds and milliseconds', () => {
      const shift = createTestShift({
        time_start: new Date('2025-11-15T09:00:00.500Z'),
        time_end: new Date('2025-11-15T10:00:00.500Z'),
      });

      expect(getShiftLength(shift)).toBe(1);
    });
  });

  describe('getRestLength', () => {
    it('should calculate 10 hours of rest between shifts', () => {
      const firstShift = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T17:00:00Z'),
      });

      const secondShift = createTestShift({
        time_start: new Date('2025-11-16T03:00:00Z'),
        time_end: new Date('2025-11-16T11:00:00Z'),
      });

      expect(getRestLength(secondShift, firstShift)).toBe(10);
    });

    it('should calculate 8 hours of rest between shifts', () => {
      const firstShift = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T17:00:00Z'),
      });

      const secondShift = createTestShift({
        time_start: new Date('2025-11-16T01:00:00Z'),
        time_end: new Date('2025-11-16T09:00:00Z'),
      });

      expect(getRestLength(secondShift, firstShift)).toBe(8);
    });

    it('should calculate 12 hours of rest between shifts', () => {
      const firstShift = createTestShift({
        time_start: new Date('2025-11-15T08:00:00Z'),
        time_end: new Date('2025-11-15T16:00:00Z'),
      });

      const secondShift = createTestShift({
        time_start: new Date('2025-11-16T04:00:00Z'),
        time_end: new Date('2025-11-16T12:00:00Z'),
      });

      expect(getRestLength(secondShift, firstShift)).toBe(12);
    });

    it('should calculate rest period of 1 hour between back-to-back shifts', () => {
      const firstShift = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T17:00:00Z'),
      });

      const secondShift = createTestShift({
        time_start: new Date('2025-11-15T18:00:00Z'),
        time_end: new Date('2025-11-16T02:00:00Z'),
      });

      expect(getRestLength(secondShift, firstShift)).toBe(1);
    });

    it('should calculate 0 hours rest when shifts are consecutive', () => {
      const firstShift = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T17:00:00Z'),
      });

      const secondShift = createTestShift({
        time_start: new Date('2025-11-15T17:00:00Z'),
        time_end: new Date('2025-11-16T01:00:00Z'),
      });

      expect(getRestLength(secondShift, firstShift)).toBe(0);
    });

    it('should calculate rest period with 30-minute gap', () => {
      const firstShift = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T17:00:00Z'),
      });

      const secondShift = createTestShift({
        time_start: new Date('2025-11-15T17:30:00Z'),
        time_end: new Date('2025-11-16T01:30:00Z'),
      });

      expect(getRestLength(secondShift, firstShift)).toBe(0.5);
    });

    it('should calculate rest period across multiple days', () => {
      const firstShift = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T17:00:00Z'),
      });

      const secondShift = createTestShift({
        time_start: new Date('2025-11-17T09:00:00Z'),
        time_end: new Date('2025-11-17T17:00:00Z'),
      });

      expect(getRestLength(secondShift, firstShift)).toBe(40);
    });

    it('should handle overnight shifts correctly', () => {
      const firstShift = createTestShift({
        time_start: new Date('2025-11-15T22:00:00Z'),
        time_end: new Date('2025-11-16T06:00:00Z'),
      });

      const secondShift = createTestShift({
        time_start: new Date('2025-11-16T18:00:00Z'),
        time_end: new Date('2025-11-17T02:00:00Z'),
      });

      expect(getRestLength(secondShift, firstShift)).toBe(12);
    });

    it('should calculate rest with precise timestamps', () => {
      const firstShift = createTestShift({
        time_start: new Date('2025-11-15T09:15:30Z'),
        time_end: new Date('2025-11-15T17:45:30Z'),
      });

      const secondShift = createTestShift({
        time_start: new Date('2025-11-16T03:45:30Z'),
        time_end: new Date('2025-11-16T11:15:30Z'),
      });

      expect(getRestLength(secondShift, firstShift)).toBe(10);
    });

    it('should return negative value when shifts overlap (second starts before first ends)', () => {
      const firstShift = createTestShift({
        time_start: new Date('2025-11-15T09:00:00Z'),
        time_end: new Date('2025-11-15T17:00:00Z'),
      });

      const secondShift = createTestShift({
        time_start: new Date('2025-11-15T15:00:00Z'),
        time_end: new Date('2025-11-15T23:00:00Z'),
      });

      expect(getRestLength(secondShift, firstShift)).toBe(-2);
    });
  });
});
