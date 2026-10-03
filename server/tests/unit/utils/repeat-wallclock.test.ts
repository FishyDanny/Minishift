import { realignToParent } from '../../../src/utils/repeat-wallclock';
import { groupAvailability } from '../../../src/services/solve-window.service';

const SYD = 'Australia/Sydney';

describe('realignToParent', () => {
  // Parent: 06:00-21:00 on Thu 1 Oct 2026 (AEST, +10).
  const parentStart = new Date('2026-09-30T20:00:00.000Z');

  it('moves a daily repeat after the October change back to 06:00 local', () => {
    // Expanded in UTC steps: 20:00Z on 4 Oct is 07:00 AEDT on 5 Oct.
    const child = {
      start: new Date('2026-10-04T20:00:00.000Z'),
      end: new Date('2026-10-05T11:00:00.000Z'),
    };
    const fixed = realignToParent(child, parentStart, SYD);
    expect(fixed.start.toISOString()).toBe('2026-10-04T19:00:00.000Z');
    expect(fixed.end.toISOString()).toBe('2026-10-05T10:00:00.000Z');
  });

  it('leaves a repeat in the same offset, or with no parent, alone', () => {
    const child = {
      start: new Date('2026-10-02T20:00:00.000Z'),
      end: new Date('2026-10-03T11:00:00.000Z'),
    };
    expect(realignToParent(child, parentStart, SYD)).toEqual(child);
    expect(realignToParent(child, null, SYD)).toEqual(child);
  });

  it('corrects in the other direction after the April change', () => {
    // Parent 06:00 on Fri 3 Apr 2026 (AEDT, +11) = 19:00Z on 2 Apr.
    const aprParent = new Date('2026-04-02T19:00:00.000Z');
    // Child one week on in UTC steps: 19:00Z 9 Apr is 05:00 AEST on 10 Apr.
    const child = {
      start: new Date('2026-04-09T19:00:00.000Z'),
      end: new Date('2026-04-10T10:00:00.000Z'),
    };
    const fixed = realignToParent(child, aprParent, SYD);
    expect(fixed.start.toISOString()).toBe('2026-04-09T20:00:00.000Z');
  });
});

describe('realignToParent with repeats written on the venue clock', () => {
  // Parent: 06:00 on Thu 1 Oct 2026 (AEST, +10).
  const parentStart = new Date('2026-09-30T20:00:00.000Z');

  it('leaves a child that is already at 06:00 local alone', () => {
    // Written by the fixed expansion: 06:00 AEDT on Mon 5 Oct is 19:00Z.
    const child = {
      start: new Date('2026-10-04T19:00:00.000Z'),
      end: new Date('2026-10-05T10:00:00.000Z'),
    };
    expect(realignToParent(child, parentStart, SYD)).toEqual(child);
  });

  it('leaves an April child already at 06:00 local alone', () => {
    const aprParent = new Date('2026-04-02T19:00:00.000Z');
    // 06:00 AEST on Fri 10 Apr is 20:00Z on the 9th.
    const child = {
      start: new Date('2026-04-09T20:00:00.000Z'),
      end: new Date('2026-04-10T04:00:00.000Z'),
    };
    expect(realignToParent(child, aprParent, SYD)).toEqual(child);
  });
});

describe('groupAvailability', () => {
  it('gives the same answer for a drifted old row and a correct new one', () => {
    const parent = new Date('2026-09-30T20:00:00.000Z');
    const out = groupAvailability(
      [
        {
          employee_id: 'old',
          start: new Date('2026-10-04T20:00:00.000Z'),
          end: new Date('2026-10-05T04:00:00.000Z'),
          parent_start: parent,
        },
        {
          employee_id: 'new',
          start: new Date('2026-10-04T19:00:00.000Z'),
          end: new Date('2026-10-05T03:00:00.000Z'),
          parent_start: parent,
        },
      ],
      SYD,
    );
    expect(out.old).toEqual(out.new);
    expect(out.new[0].start).toBe('2026-10-04T19:00:00.000Z');
  });

  it('realigns repeats while grouping by employee', () => {
    const out = groupAvailability(
      [
        {
          employee_id: 'sara',
          start: new Date('2026-09-30T20:00:00.000Z'),
          end: new Date('2026-10-01T11:00:00.000Z'),
          parent_start: null,
        },
        {
          employee_id: 'sara',
          start: new Date('2026-10-04T20:00:00.000Z'),
          end: new Date('2026-10-05T11:00:00.000Z'),
          parent_start: new Date('2026-09-30T20:00:00.000Z'),
        },
      ],
      SYD,
    );
    expect(out.sara.map((w) => w.start)).toEqual([
      '2026-09-30T20:00:00.000Z',
      '2026-10-04T19:00:00.000Z',
    ]);
  });
});
