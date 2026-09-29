import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { pool } from '../utils/database';
import {
  addLocalDays,
  formatLocalDate,
  nextVenueMonday,
  venueInstant,
  type LocalDateParts,
} from '../utils/venue-time';
import { getCompanySettings } from '../data-access/settings.repository';
import {
  getOnboardingCounts,
  clearSampleData,
} from '../data-access/getting-started.repository';
import type {
  OnboardingStatus,
  OnboardingStepId,
  SampleDataResult,
} from '../../../shared/types/onboarding.types';
import { conflict } from '../utils/errors';

/**
 * The sample crew. Deliberately a small hospitality venue, because that is
 * the profile docs/GTM.md §1 targets first and the shape of the roster has to
 * look like something the owner recognises.
 *
 * These are rostering records, not accounts. Each gets an unusable password
 * (see createSampleStaff) so nobody can sign in as a fictional employee.
 */
/** One availability window: a weekday (0 = Monday) and local hours. */
export interface SampleWindow {
  day: number;
  from: number;
  to: number;
}

export interface SampleCrewMember {
  firstName: string;
  lastName: string;
  employmentType: 'full-time' | 'part-time' | 'casual';
  availability: readonly SampleWindow[];
}

const weekdays = (days: number[], from: number, to: number): SampleWindow[] =>
  days.map((day) => ({ day, from, to }));

/**
 * Availability is written out per person rather than generated, so the week
 * behaves like a real one: weekday openers, evening casuals, and a thin
 * weekend. Jordan is the only person who can open or close on Saturday and
 * the only one available at 06:00 on Sunday, so one of those three shifts
 * cannot be filled without a 9-hour turnaround. That leaves one honest gap
 * for the "why couldn't this shift be filled?" explanation to show, instead
 * of a sample that fills itself perfectly and teaches nothing.
 */
export const SAMPLE_CREW: readonly SampleCrewMember[] = [
  {
    firstName: 'Sara',
    lastName: 'Kaur',
    employmentType: 'part-time',
    availability: weekdays([0, 1, 2, 3, 4], 6, 16),
  },
  {
    firstName: 'Jordan',
    lastName: 'Tan',
    employmentType: 'full-time',
    availability: weekdays([1, 2, 3, 4, 5, 6], 6, 21),
  },
  {
    firstName: 'Mia',
    lastName: 'Rossi',
    employmentType: 'casual',
    availability: [
      ...weekdays([0, 2, 4], 11, 21),
      { day: 5, from: 11, to: 16 },
    ],
  },
  {
    firstName: 'Alex',
    lastName: 'Brown',
    employmentType: 'casual',
    availability: weekdays([0, 1, 2, 3], 16, 21),
  },
  {
    firstName: 'Lisa',
    lastName: 'Park',
    employmentType: 'part-time',
    availability: weekdays([2, 3, 4, 6], 11, 21),
  },
  {
    firstName: 'Sam',
    lastName: 'Wu',
    employmentType: 'casual',
    availability: [...weekdays([3, 4], 11, 21), { day: 6, from: 7, to: 21 }],
  },
];

/** Open, mid and close — the pattern a cafe actually rosters. */
const SHIFT_PATTERN = [
  { startHour: 6, endHour: 11 },
  { startHour: 11, endHour: 16 },
  { startHour: 16, endHour: 21 },
];

/**
 * The instant at which it is `hour` o'clock at the venue on `day`, with the
 * offset for that date. Date#setHours would give the hour in the *server's*
 * zone (UTC in the container), and a fixed offset would put every shift after
 * a daylight-saving change an hour out.
 */
const atVenueHour = (
  day: LocalDateParts,
  hour: number,
  timeZone: string,
): Date => venueInstant(timeZone, day, hour);

export class GettingStartedService {
  /**
   * Where this company is between signing up and publishing a roster.
   *
   * Derived from the data on every read rather than stored as flags, so a
   * venue that did things in another order — staff joined by invite code
   * before the owner opened the checklist — sees the truth rather than a
   * stale record of which buttons were pressed.
   */
  static async status(companyId: string): Promise<OnboardingStatus> {
    const counts = await getOnboardingCounts(companyId);

    const steps: Record<OnboardingStepId, boolean> = {
      venue: counts.settings_saved,
      // More than one profile means somebody other than the owner exists.
      staff: counts.staff_count > 1,
      availability: counts.availability_count > 0,
      shifts: counts.shift_count > 0,
      schedule: counts.assigned_shift_count > 0,
      publish: counts.published_roster_count > 0,
    };

    return {
      steps,
      staffCount: counts.staff_count,
      availabilityCount: counts.availability_count,
      shiftCount: counts.shift_count,
      assignedShiftCount: counts.assigned_shift_count,
      publishedRosterCount: counts.published_roster_count,
      hasSampleData: counts.has_sample_data,
      complete: Object.values(steps).every(Boolean),
    };
  }

  /**
   * Fill the current company with a week it can actually solve.
   *
   * The point is the empty-calendar problem: a trial that opens on nothing
   * has no way to see what the auto-scheduler does, and the scheduler needs
   * staff, availability and unassigned shifts before it has a problem to
   * solve. This lays down all three and stops there — the assignment is left
   * undone on purpose, because watching the solver fill it is the thing worth
   * seeing.
   *
   * Every row is flagged is_sample so `clear` can take it all back out.
   */
  static async loadSample(
    companyId: string,
    createdBy: string,
  ): Promise<SampleDataResult> {
    const existing = await getOnboardingCounts(companyId);
    if (existing.has_sample_data) {
      throw conflict(
        'This company already has sample data. Clear it before loading it again.',
      );
    }

    // Next week on the venue's clock: the week an owner rosters on a Sunday
    // night. The current week was used before, which on a Tuesday put two
    // of the seven days in the past and could straddle a month, so a
    // one-month solve filled half of it and the rest looked like a failure.
    const { timezone } = await getCompanySettings(companyId);
    const weekStart = nextVenueMonday(timezone);
    const days = Array.from({ length: 7 }, (_, i) =>
      addLocalDays(weekStart, i),
    );

    // A sample employee is a roster record, never a login. The password hash
    // column is NOT NULL, so it gets a hash of bytes nobody has ever seen —
    // the plaintext is discarded here and cannot be recovered.
    const unusablePassword = await bcrypt.hash(
      randomBytes(32).toString('hex'),
      10,
    );
    const emailTag = companyId.slice(0, 8);

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const staffIds: string[] = [];
      for (const member of SAMPLE_CREW) {
        const email = `${member.firstName.toLowerCase()}.${member.lastName.toLowerCase()}.${emailTag}@sample.minishift.invalid`;
        const { rows } = await client.query<{ id: string }>(
          `INSERT INTO profiles
             (email, password_hash, first_name, last_name, role,
              employment_type, company_id, is_sample)
           VALUES ($1, $2, $3, $4, 'employee', $5, $6, true)
           RETURNING id`,
          [
            email,
            unusablePassword,
            member.firstName,
            member.lastName,
            member.employmentType,
            companyId,
          ],
        );
        staffIds.push(rows[0].id);
      }

      let availabilityCreated = 0;
      for (const [i, employeeId] of staffIds.entries()) {
        for (const window of SAMPLE_CREW[i].availability) {
          const day = days[window.day];
          await client.query(
            `INSERT INTO availabilities
               (employee_id, company_id, start, "end", full_day, repeat, is_sample)
             VALUES ($1, $2, $3, $4, false, 'None', true)`,
            [
              employeeId,
              companyId,
              atVenueHour(day, window.from, timezone).toISOString(),
              atVenueHour(day, window.to, timezone).toISOString(),
            ],
          );
          availabilityCreated += 1;
        }
      }

      let shiftsCreated = 0;
      let rostersCreated = 0;
      for (const day of days) {
        const roster = await client.query<{ id: string }>(
          `INSERT INTO rosters (date, roster_name, company_id, created_by, is_sample)
           VALUES ($1, $2, $3, $4, true)
           RETURNING id`,
          [
            formatLocalDate(day),
            `Sample week — ${formatLocalDate(day)}`,
            companyId,
            createdBy,
          ],
        );
        const rosterId = roster.rows[0].id;
        rostersCreated += 1;

        const shiftIds: number[] = [];
        for (const pattern of SHIFT_PATTERN) {
          const { rows } = await client.query<{ id: string }>(
            `INSERT INTO shifts
               (employee_id, company_id, roster_id, time_start, time_end,
                location, role_tag, date, created_by, is_sample)
             VALUES (NULL, $1, $2, $3, $4, $5, 'employee', $6, $7, true)
             RETURNING id`,
            [
              companyId,
              rosterId,
              atVenueHour(day, pattern.startHour, timezone).toISOString(),
              atVenueHour(day, pattern.endHour, timezone).toISOString(),
              'Main floor',
              formatLocalDate(day),
              createdBy,
            ],
          );
          shiftIds.push(Number(rows[0].id));
          shiftsCreated += 1;
        }

        // rosters.shifts is the JSONB id list the roster grid reads.
        await client.query(
          'UPDATE rosters SET shifts = $1::jsonb WHERE id = $2',
          [JSON.stringify(shiftIds), rosterId],
        );
      }

      await client.query('COMMIT');

      return {
        staffCreated: staffIds.length,
        availabilityCreated,
        shiftsCreated,
        rostersCreated,
        weekStart: formatLocalDate(weekStart),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /** Take the sample week back out, leaving anything real untouched. */
  static async clear(companyId: string): Promise<{ removed: number }> {
    return clearSampleData(companyId);
  }
}
