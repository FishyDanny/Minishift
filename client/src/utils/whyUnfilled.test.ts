import {
  clockOf,
  dayOf,
  dependsOnRoster,
  describeReason,
  hoursOf,
  monthOf,
  summariseShift,
} from './whyUnfilled';
import type { UnassignedShift } from '@shared/types/scheduler.types';

const sundayOpen = {
  start: '2026-10-11T06:00:00',
  end: '2026-10-11T11:00:00',
};

describe('formatting helpers', () => {
  it('reads venue-local times without touching the browser timezone', () => {
    expect(clockOf('2026-10-11T06:00:00')).toBe('06:00');
    expect(dayOf('2026-10-11T06:00:00')).toBe('Sun 11 Oct');
    expect(dayOf('2026-10-05')).toBe('Mon 5 Oct');
    expect(monthOf('2026-10')).toBe('October 2026');
    expect(hoursOf(9)).toBe('9h');
    expect(hoursOf(9.5)).toBe('9.5h');
  });
});

describe('describeReason', () => {
  it('says when someone is not available, and when they are', () => {
    expect(
      describeReason(
        { code: 'unavailable', source: 'existing', windows: [] },
        sundayOpen,
      ),
    ).toBe("isn't available on Sun 11 Oct.");
    expect(
      describeReason(
        {
          code: 'unavailable',
          source: 'existing',
          windows: [
            { start: '2026-10-11T07:00:00', end: '2026-10-11T21:00:00' },
          ],
        },
        sundayOpen,
      ),
    ).toBe('is only available 07:00–21:00 that day.');
  });

  it('explains a short rest after a close the night before', () => {
    expect(
      describeReason(
        {
          code: 'rest',
          source: 'roster',
          other_start: '2026-10-10T16:00:00',
          other_end: '2026-10-10T21:00:00',
          rest_hours: 9,
          limit_hours: 10,
        },
        sundayOpen,
      ),
    ).toBe(
      'would get only 9h rest after finishing at 21:00 on Sat 10 Oct (your minimum is 10h).',
    );
  });

  it('explains a short rest before a shift the next morning', () => {
    expect(
      describeReason(
        {
          code: 'rest',
          source: 'roster',
          other_start: '2026-10-11T06:00:00',
          other_end: '2026-10-11T11:00:00',
          rest_hours: 9,
          limit_hours: 10,
        },
        { start: '2026-10-10T16:00:00', end: '2026-10-10T21:00:00' },
      ),
    ).toBe(
      'would get only 9h rest before starting at 06:00 on Sun 11 Oct (your minimum is 10h).',
    );
  });

  it('covers the hour limits, role, overlap and missing availability', () => {
    expect(
      describeReason(
        {
          code: 'daily',
          source: 'roster',
          date: '2026-10-06',
          hours_already: 10,
          shift_hours: 5,
          limit_hours: 12,
        },
        sundayOpen,
      ),
    ).toBe('would work 15h on Tue 6 Oct, over the 12h daily limit.');
    expect(
      describeReason(
        {
          code: 'monthly',
          source: 'existing',
          month: '2026-10',
          hours_already: 150,
          shift_hours: 5,
          limit_hours: 152,
        },
        sundayOpen,
      ),
    ).toBe('would reach 155h in October 2026, over the 152h monthly limit.');
    expect(
      describeReason(
        {
          code: 'role',
          source: 'existing',
          employee_role: 'employee',
          shift_role: 'team_leader',
        },
        sundayOpen,
      ),
    ).toBe('is a team member, and this shift needs a team leader.');
    expect(
      describeReason(
        {
          code: 'overlap',
          source: 'roster',
          other_start: '2026-10-11T05:00:00',
          other_end: '2026-10-11T10:00:00',
        },
        sundayOpen,
      ),
    ).toBe('is already working 05:00–10:00 that day.');
    expect(
      describeReason(
        { code: 'no_availability', source: 'existing' },
        sundayOpen,
      ),
    ).toBe('has no availability entered for this period.');
  });
});

describe('summariseShift', () => {
  const shift: UnassignedShift = {
    shift_id: 21,
    ...sundayOpen,
    role_tag: 'employee',
    blockers: [
      {
        employee_id: 'jordan',
        reasons: [
          {
            code: 'rest',
            source: 'roster',
            other_start: '2026-10-10T16:00:00',
            other_end: '2026-10-10T21:00:00',
            rest_hours: 9,
            limit_hours: 10,
          },
        ],
      },
      {
        employee_id: 'sam',
        reasons: [
          {
            code: 'unavailable',
            source: 'existing',
            windows: [
              { start: '2026-10-11T07:00:00', end: '2026-10-11T21:00:00' },
            ],
          },
        ],
      },
      {
        employee_id: 'sara',
        reasons: [{ code: 'unavailable', source: 'existing', windows: [] }],
      },
    ],
    unexplained: [],
  };

  it('counts people per reason, most common first', () => {
    expect(summariseShift(shift)).toBe('2 not available, 1 rest period');
  });

  it('notices when a reason depends on this roster', () => {
    expect(dependsOnRoster(shift)).toBe(true);
  });

  it('is honest when someone could have taken it', () => {
    expect(
      summariseShift({ ...shift, blockers: [], unexplained: ['mia'] }),
    ).toBe('Someone could take it; run the scheduler again.');
  });
});

describe('summariseShift on a saved roster', () => {
  it('says a shift someone could take is fillable, not a timeout', () => {
    expect(
      summariseShift(
        {
          shift_id: 1,
          start: '2026-10-05T06:00:00',
          end: '2026-10-05T11:00:00',
          role_tag: 'employee',
          blockers: [
            {
              employee_id: 'sam',
              reasons: [
                { code: 'unavailable', source: 'existing', windows: [] },
              ],
            },
          ],
          unexplained: ['sara', 'jordan'],
        },
        'roster',
      ),
    ).toBe('2 people could take it');
  });
});
