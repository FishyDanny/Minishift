/**
 * Demo data seeder — a small cafe with a full week of open shifts.
 *
 * Creates (or reuses) a company, an admin, and a crew with availability, then
 * lays down a week of *unassigned* shifts so the auto-scheduler has something
 * real to solve. Safe to re-run: everything keys off the admin email and
 * existing shifts for the target week are cleared first.
 *
 *   npm --prefix server run seed:demo
 *
 * Dev and demo only. It writes plaintext-derived credentials that are printed
 * to the console, so never point it at a production DATABASE_URL.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool } from '../src/utils/database';
import { utcOffsetHoursFor } from '../src/utils/timezone';
import { DEFAULT_TIMEZONE } from '../../shared/types/settings.types';

const COMPANY_NAME = 'Brew & Co Cafe';
const ADMIN_EMAIL = 'owner@brewco.test';
const DEMO_PASSWORD = 'MinishiftDemo123';

interface CrewMember {
  firstName: string;
  lastName: string;
  email: string;
  role: 'employee' | 'team_leader' | 'manager' | 'admin';
  employmentType: 'casual' | 'part-time' | 'full-time';
}

const CREW: CrewMember[] = [
  {
    firstName: 'Sara',
    lastName: 'Kaur',
    email: 'sara@brewco.test',
    role: 'employee',
    employmentType: 'part-time',
  },
  {
    firstName: 'Jordan',
    lastName: 'Tan',
    email: 'jordan@brewco.test',
    role: 'employee',
    employmentType: 'full-time',
  },
  {
    firstName: 'Mia',
    lastName: 'Rossi',
    email: 'mia@brewco.test',
    role: 'employee',
    employmentType: 'casual',
  },
  {
    firstName: 'Alex',
    lastName: 'Brown',
    email: 'alex@brewco.test',
    role: 'employee',
    employmentType: 'casual',
  },
  {
    firstName: 'Lisa',
    lastName: 'Park',
    email: 'lisa@brewco.test',
    role: 'employee',
    employmentType: 'part-time',
  },
  {
    firstName: 'Sam',
    lastName: 'Wu',
    email: 'sam@brewco.test',
    role: 'employee',
    employmentType: 'casual',
  },
  {
    firstName: 'Dani',
    lastName: 'Cole',
    email: 'dani@brewco.test',
    role: 'team_leader',
    employmentType: 'full-time',
  },
];

/** Daily shift pattern: open, mid and close. */
const SHIFT_PATTERN = [
  { startHour: 6, endHour: 11, role: 'employee' },
  { startHour: 11, endHour: 16, role: 'employee' },
  { startHour: 16, endHour: 21, role: 'employee' },
];

/** Monday of the week containing `d`. */
const mondayOf = (d: Date): Date => {
  const out = new Date(d);
  const dow = out.getDay(); // 0 = Sunday
  const delta = dow === 0 ? -6 : 1 - dow;
  out.setDate(out.getDate() + delta);
  out.setHours(0, 0, 0, 0);
  return out;
};

/**
 * The instant at which it is `hour` o'clock at the venue on `day`.
 *
 * Date#setHours would give the server's hour instead, so seeding from the UTC
 * container put this Surry Hills cafe's 06:00 opening at 17:00 local -- the
 * first thing a prospect looks at, eleven hours out.
 */
const atHour = (day: Date, hour: number): Date => {
  const asIfUtc = new Date(
    Date.UTC(day.getFullYear(), day.getMonth(), day.getDate(), hour),
  );
  const offset = utcOffsetHoursFor(DEFAULT_TIMEZONE, asIfUtc);
  return new Date(asIfUtc.getTime() - offset * 60 * 60 * 1000);
};

const ymd = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

async function seed(): Promise<void> {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // --- Company + admin -------------------------------------------------
    const existingAdmin = await client.query<{ company_id: string }>(
      'SELECT company_id FROM profiles WHERE email = $1',
      [ADMIN_EMAIL],
    );

    let companyId: string;
    if (existingAdmin.rows[0]?.company_id) {
      companyId = existingAdmin.rows[0].company_id;
      console.log(`Reusing existing demo company ${companyId}`);
    } else {
      const company = await client.query<{ id: string }>(
        `INSERT INTO companies (name, plan, trial_ends_at, subscription_status)
         VALUES ($1, 'trial', now() + interval '14 days', 'trialing')
         RETURNING id`,
        [COMPANY_NAME],
      );
      companyId = company.rows[0].id;
      await client.query(
        `INSERT INTO profiles (email, password_hash, first_name, last_name, role, employment_type, company_id)
         VALUES ($1, $2, 'Dana', 'Reyes', 'admin', 'full-time', $3)`,
        [ADMIN_EMAIL, passwordHash, companyId],
      );
      console.log(`Created demo company ${companyId}`);
    }

    // --- Crew ------------------------------------------------------------
    const crewIds: string[] = [];
    for (const member of CREW) {
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO profiles (email, password_hash, first_name, last_name, role, employment_type, company_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (email) DO UPDATE
           SET first_name = EXCLUDED.first_name,
               last_name  = EXCLUDED.last_name,
               role       = EXCLUDED.role,
               company_id = EXCLUDED.company_id
         RETURNING id`,
        [
          member.email,
          passwordHash,
          member.firstName,
          member.lastName,
          member.role,
          member.employmentType,
          companyId,
        ],
      );
      crewIds.push(rows[0].id);
    }
    console.log(`Seeded ${crewIds.length} staff`);

    // --- Target week -----------------------------------------------------
    const weekStart = mondayOf(new Date());
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      return d;
    });
    const weekEnd = new Date(days[6]);
    weekEnd.setHours(23, 59, 59, 999);

    // Clear the week so re-running does not stack duplicate shifts.
    await client.query(
      `DELETE FROM shifts
       WHERE company_id = $1 AND time_start >= $2 AND time_start <= $3`,
      [companyId, weekStart.toISOString(), weekEnd.toISOString()],
    );
    await client.query(
      `DELETE FROM availabilities
       WHERE company_id = $1 AND start >= $2 AND start <= $3`,
      [companyId, weekStart.toISOString(), weekEnd.toISOString()],
    );

    // --- Availability ----------------------------------------------------
    // Each member is available 06:00-21:00 on five of the seven days, offset
    // per person so the solver has to make real choices rather than a
    // trivially uniform assignment.
    let availabilityCount = 0;
    for (const [i, employeeId] of crewIds.entries()) {
      for (const [dayIndex, day] of days.entries()) {
        if ((dayIndex + i) % 7 >= 5) continue; // two days off, rotating
        await client.query(
          `INSERT INTO availabilities (employee_id, company_id, start, "end", full_day, repeat)
           VALUES ($1, $2, $3, $4, false, 'None')`,
          [
            employeeId,
            companyId,
            atHour(day, 6).toISOString(),
            atHour(day, 21).toISOString(),
          ],
        );
        availabilityCount += 1;
      }
    }
    console.log(`Seeded ${availabilityCount} availability windows`);

    // --- Open shifts -----------------------------------------------------
    const adminRow = await client.query<{ id: string }>(
      'SELECT id FROM profiles WHERE email = $1',
      [ADMIN_EMAIL],
    );
    const adminId = adminRow.rows[0].id;

    let shiftCount = 0;
    for (const day of days) {
      const roster = await client.query<{ id: string }>(
        `INSERT INTO rosters (date, roster_name, company_id, created_by)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [ymd(day), `${COMPANY_NAME} — ${ymd(day)}`, companyId, adminId],
      );
      const rosterId = roster.rows[0].id;
      const shiftIds: string[] = [];

      for (const pattern of SHIFT_PATTERN) {
        const { rows } = await client.query<{ id: string }>(
          `INSERT INTO shifts
             (employee_id, company_id, roster_id, time_start, time_end, location, role_tag, date, created_by)
           VALUES (NULL, $1, $2, $3, $4, 'Surry Hills', $5, $6, $7)
           RETURNING id`,
          [
            companyId,
            rosterId,
            atHour(day, pattern.startHour).toISOString(),
            atHour(day, pattern.endHour).toISOString(),
            pattern.role,
            ymd(day),
            adminId,
          ],
        );
        shiftIds.push(rows[0].id);
        shiftCount += 1;
      }

      // rosters.shifts is a JSONB id list the roster page reads.
      await client.query(
        'UPDATE rosters SET shifts = $1::jsonb WHERE id = $2',
        [JSON.stringify(shiftIds.map(Number)), rosterId],
      );
    }
    console.log(
      `Seeded ${shiftCount} unassigned shifts for w/c ${ymd(weekStart)}`,
    );

    await client.query('COMMIT');

    console.log('\nDemo data ready.');
    console.log(`  Sign in: ${ADMIN_EMAIL} / ${DEMO_PASSWORD}`);
    console.log('  Then open Auto-Scheduler and generate a roster.');
  } catch (err) {
    await pool.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

seed()
  .then(() => pool.end())
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error('Seeding failed:', err);
    process.exit(1);
  });
