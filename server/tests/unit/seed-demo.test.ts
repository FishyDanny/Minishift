jest.mock('../../src/utils/database', () => ({ pool: {} }));

import {
  DEMO_STAFF,
  DEMO_OWNER_EMAIL,
  planDemo,
} from '../../scripts/seed-demo';

/**
 * #87: the demo venue has to look like a real cafe and contain exactly one
 * shift the solver must refuse. These check the plan the seed lays down; the
 * refusal itself was checked by running the real solver over the same plan.
 */
describe('demo seed plan', () => {
  const plan = planDemo({ year: 2026, month: 10, day: 5 });

  const whoCanWork = (date: string, start: number, end: number): string[] =>
    plan.availability
      .filter((a) => a.date === date && a.from <= start && a.to >= end)
      .map((a) => DEMO_STAFF[a.staff].firstName);

  it('has about twelve fictional staff on a reserved test domain', () => {
    expect(DEMO_STAFF).toHaveLength(12);
    expect(DEMO_OWNER_EMAIL.endsWith('@laneway.test')).toBe(true);
  });

  it('lays down two weeks of open, mid and close shifts', () => {
    expect(plan.weeks).toEqual(['2026-10-05', '2026-10-12']);
    expect(plan.shifts).toHaveLength(42);
  });

  it('has someone available for every shift', () => {
    for (const s of plan.shifts) {
      expect(whoCanWork(s.date, s.startHour, s.endHour).length).toBeGreaterThan(
        0,
      );
    }
  });

  it('leaves only Jordan for the Saturday close and the Sunday open, 9h apart', () => {
    for (const [sat, sun] of [
      ['2026-10-10', '2026-10-11'],
      ['2026-10-17', '2026-10-18'],
    ]) {
      expect(whoCanWork(sat, 16, 21)).toEqual(['Jordan']);
      expect(whoCanWork(sun, 6, 11)).toEqual(['Jordan']);
    }
  });

  it('gives weekdays a real choice of people', () => {
    expect(whoCanWork('2026-10-06', 16, 21).length).toBeGreaterThanOrEqual(3);
  });
});
