import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { pool } from '../utils/database';
import { utcOffsetHoursFor } from '../utils/timezone';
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
const SAMPLE_CREW = [
  { firstName: 'Sara', lastName: 'Kaur', employmentType: 'part-time' },
  { firstName: 'Jordan', lastName: 'Tan', employmentType: 'full-time' },
  { firstName: 'Mia', lastName: 'Rossi', employmentType: 'casual' },
  { firstName: 'Alex', lastName: 'Brown', employmentType: 'casual' },
  { firstName: 'Lisa', lastName: 'Park', employmentType: 'part-time' },
  { firstName: 'Sam', lastName: 'Wu', employmentType: 'casual' },
] as const;

/** Open, mid and close — the pattern a cafe actually rosters. */
const SHIFT_PATTERN = [
  { startHour: 6, endHour: 11 },
  { startHour: 11, endHour: 16 },
  { startHour: 16, endHour: 21 },
];

/** Monday of the week containing `d`, at local midnight. */
const mondayOf = (d: Date): Date => {
  const out = new Date(d);
  const dow = out.getDay(); // 0 = Sunday
  out.setDate(out.getDate() + (dow === 0 ? -6 : 1 - dow));
  out.setHours(0, 0, 0, 0);
  return out;
};

/**
 * The instant at which it is `hour` o'clock at the venue on `day`.
 *
 * Date#setHours would give the hour in the *server's* zone. The backend
 * container runs in UTC, so that would put a Sydney venue's 06:00 opening at
 * 17:00 local — the first thing a prospect looks at, eleven hours out.
 */
const atVenueHour = (day: Date, hour: number, timeZone: string): Date => {
  const asIfUtc = new Date(
    Date.UTC(day.getFullYear(), day.getMonth(), day.getDate(), hour),
  );
  const offset = utcOffsetHoursFor(timeZone, asIfUtc);
  return new Date(asIfUtc.getTime() - offset * 60 * 60 * 1000);
};

const ymd = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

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

    const { timezone } = await getCompanySettings(companyId);
    const weekStart = mondayOf(new Date());
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      return d;
    });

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

      // Five available days each, rotated per person, so the solver has to
      // make real choices instead of a uniform assignment that would look
      // impressive and prove nothing.
      let availabilityCreated = 0;
      for (const [i, employeeId] of staffIds.entries()) {
        for (const [dayIndex, day] of days.entries()) {
          if ((dayIndex + i) % 7 >= 5) continue;
          await client.query(
            `INSERT INTO availabilities
               (employee_id, company_id, start, "end", full_day, repeat, is_sample)
             VALUES ($1, $2, $3, $4, false, 'None', true)`,
            [
              employeeId,
              companyId,
              atVenueHour(day, 6, timezone).toISOString(),
              atVenueHour(day, 21, timezone).toISOString(),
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
          [ymd(day), `Sample week — ${ymd(day)}`, companyId, createdBy],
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
              ymd(day),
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
        weekStart: ymd(weekStart),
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
