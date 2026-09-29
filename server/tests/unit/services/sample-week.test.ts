import { SAMPLE_CREW } from '../../../src/services/getting-started.service';

// The sample week is a teaching aid: it should fill almost completely and
// leave exactly one gap that the why-unfilled explanation can account for.
// These tests pin the availability pattern that produces that gap.

const SHIFTS = [
  { from: 6, to: 11 },
  { from: 11, to: 16 },
  { from: 16, to: 21 },
];

const availableFor = (day: number, from: number, to: number): string[] =>
  SAMPLE_CREW.filter((m) =>
    m.availability.some((w) => w.day === day && w.from <= from && w.to >= to),
  ).map((m) => m.firstName);

describe('sample week availability', () => {
  it('uses fictional staff only, six of them', () => {
    expect(SAMPLE_CREW.map((m) => `${m.firstName} ${m.lastName}`)).toEqual([
      'Sara Kaur',
      'Jordan Tan',
      'Mia Rossi',
      'Alex Brown',
      'Lisa Park',
      'Sam Wu',
    ]);
  });

  it('has someone available for every one of the 21 shifts', () => {
    for (let day = 0; day < 7; day += 1) {
      for (const s of SHIFTS) {
        expect(availableFor(day, s.from, s.to).length).toBeGreaterThan(0);
      }
    }
  });

  it('leaves only Jordan for the Saturday open and close and the Sunday open', () => {
    expect(availableFor(5, 6, 11)).toEqual(['Jordan']);
    expect(availableFor(5, 16, 21)).toEqual(['Jordan']);
    expect(availableFor(6, 6, 11)).toEqual(['Jordan']);
    // Saturday close to Sunday open is 9 hours, under the 10-hour default,
    // so one of the three has to stay open.
  });

  it('keeps every window inside the trading day', () => {
    for (const m of SAMPLE_CREW) {
      for (const w of m.availability) {
        expect(w.day).toBeGreaterThanOrEqual(0);
        expect(w.day).toBeLessThan(7);
        expect(w.from).toBeLessThan(w.to);
      }
    }
  });
});
