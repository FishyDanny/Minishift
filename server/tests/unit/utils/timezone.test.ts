import { utcOffsetHoursFor } from '../../../src/utils/timezone';

// The offset decides where the venue's day starts, which is what the 12-hour
// daily cap and the 10-hour rest period are measured against. Getting it wrong
// shifts every roster.
describe('utcOffsetHoursFor', () => {
  it('returns 0 for UTC', () => {
    expect(utcOffsetHoursFor('UTC', new Date('2026-08-05T00:00:00Z'))).toBe(0);
  });

  it('returns +10 for Sydney in winter (AEST)', () => {
    expect(
      utcOffsetHoursFor('Australia/Sydney', new Date('2026-08-05T00:00:00Z')),
    ).toBe(10);
  });

  it('returns +11 for Sydney in daylight saving (AEDT)', () => {
    expect(
      utcOffsetHoursFor('Australia/Sydney', new Date('2026-01-15T00:00:00Z')),
    ).toBe(11);
  });

  it('returns +10 for Brisbane year-round (no daylight saving)', () => {
    expect(
      utcOffsetHoursFor('Australia/Brisbane', new Date('2026-01-15T00:00:00Z')),
    ).toBe(10);
    expect(
      utcOffsetHoursFor('Australia/Brisbane', new Date('2026-08-05T00:00:00Z')),
    ).toBe(10);
  });

  it('handles a half-hour zone', () => {
    expect(
      utcOffsetHoursFor('Australia/Adelaide', new Date('2026-08-05T00:00:00Z')),
    ).toBe(9.5);
  });

  it('falls back to UTC for an unknown zone rather than the server clock', () => {
    expect(
      utcOffsetHoursFor('Mars/Olympus_Mons', new Date('2026-08-05T00:00:00Z')),
    ).toBe(0);
  });

  it('does not mutate the date it is given', () => {
    const at = new Date('2026-08-05T12:34:56.789Z');
    const before = at.getTime();
    utcOffsetHoursFor('Australia/Sydney', at);
    expect(at.getTime()).toBe(before);
  });
});
