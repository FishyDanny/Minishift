/**
 * Demo venue for sales calls (#87): a fictional cafe with twelve staff, their
 * availability, and two weeks of open shifts, one of which the solver has to
 * refuse because filling it would break the venue's 10-hour rest rule.
 *
 *   DEMO_PASSWORD='...' npm --prefix server run seed:demo
 *
 * Every run resets the demo: it deletes the demo venue (found by its owner's
 * email) and everything in it, then builds it again for the next two weeks
 * on the venue's clock, so a call always starts from the same place.
 *
 * Safety:
 *   - Refuses to run with NODE_ENV=production unless
 *     DEMO_SEED_ALLOW_PRODUCTION=yes is also set, because it deletes a
 *     workspace. Creating a demo login on a live site is the owner's call.
 *   - The password comes from DEMO_PASSWORD, must meet the app's password
 *     rule, and is never printed.
 *   - Everyone in it is fictional, with @laneway.test addresses (a reserved
 *     test domain), so no email can ever reach a real person.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool, redis } from '../src/utils/database';
import {
  addLocalDays,
  formatLocalDate,
  nextVenueMonday,
  venueInstant,
  type LocalDateParts,
} from '../src/utils/venue-time';
import { DEFAULT_TIMEZONE } from '../../shared/types/settings.types';
import {
  isStrongPassword,
  PASSWORD_RULE_MESSAGE,
} from '../../shared/types/password';

export const DEMO_VENUE = 'Laneway Coffee';
export const DEMO_OWNER_EMAIL = 'owner@laneway.test';
const TIMEZONE = DEFAULT_TIMEZONE; // Australia/Sydney

type Role = 'employee' | 'team_leader' | 'manager';
type Employment = 'casual' | 'part-time' | 'full-time';

/** One availability window: a weekday (0 = Monday) and local hours. */
interface Window {
  day: number;
  from: number;
  to: number;
}

export interface DemoStaff {
  firstName: string;
  lastName: string;
  role: Role;
  employmentType: Employment;
  availability: readonly Window[];
}

const days = (list: number[], from: number, to: number): Window[] =>
  list.map((day) => ({ day, from, to }));

const WEEKDAYS = [0, 1, 2, 3, 4];

/**
 * Written out per person so the week looks like a real cafe: weekday
 * openers, evening casuals, students on weekends. Only Jordan can work the
 * Saturday open, the Saturday close or the Sunday open, which is the
 * deliberate near-breach (see NEAR_BREACH below).
 */
export const DEMO_STAFF: readonly DemoStaff[] = [
  {
    firstName: 'Sara',
    lastName: 'Kaur',
    role: 'manager',
    employmentType: 'full-time',
    availability: days(WEEKDAYS, 6, 16),
  },
  {
    firstName: 'Jordan',
    lastName: 'Tan',
    role: 'team_leader',
    employmentType: 'full-time',
    availability: [...days([2, 3, 4], 11, 21), ...days([5, 6], 6, 21)],
  },
  {
    firstName: 'Mia',
    lastName: 'Rossi',
    role: 'employee',
    employmentType: 'casual',
    availability: [...days([0, 2, 4], 11, 21), { day: 5, from: 11, to: 16 }],
  },
  {
    firstName: 'Alex',
    lastName: 'Brown',
    role: 'employee',
    employmentType: 'casual',
    availability: days([0, 1, 2, 3], 16, 21),
  },
  {
    firstName: 'Lisa',
    lastName: 'Park',
    role: 'employee',
    employmentType: 'part-time',
    availability: days([1, 2, 3, 4], 11, 21),
  },
  {
    firstName: 'Sam',
    lastName: 'Wu',
    role: 'employee',
    employmentType: 'casual',
    availability: [...days([3, 4], 11, 21), { day: 6, from: 7, to: 16 }],
  },
  {
    firstName: 'Priya',
    lastName: 'Nair',
    role: 'employee',
    employmentType: 'part-time',
    availability: days([0, 1, 2], 6, 16),
  },
  {
    firstName: 'Noah',
    lastName: 'Bell',
    role: 'employee',
    employmentType: 'casual',
    availability: [...days([0, 1], 11, 21), { day: 5, from: 7, to: 16 }],
  },
  {
    firstName: 'Ella',
    lastName: 'Chen',
    role: 'employee',
    employmentType: 'casual',
    availability: [...days([3, 4], 6, 16), { day: 6, from: 11, to: 16 }],
  },
  {
    firstName: 'Tom',
    lastName: 'Walsh',
    role: 'employee',
    employmentType: 'part-time',
    availability: days([0, 1, 2, 3, 4], 16, 21),
  },
  {
    firstName: 'Zoe',
    lastName: 'Adams',
    role: 'employee',
    employmentType: 'casual',
    availability: [...days([1, 3], 6, 11), { day: 5, from: 11, to: 16 }],
  },
  {
    firstName: 'Ben',
    lastName: 'Ortiz',
    role: 'employee',
    employmentType: 'casual',
    availability: [
      { day: 5, from: 11, to: 16 },
      { day: 6, from: 11, to: 21 },
    ],
  },
];

/** Open, mid and close, every day. */
const SHIFT_PATTERN = [
  { startHour: 6, endHour: 11 },
  { startHour: 11, endHour: 16 },
  { startHour: 16, endHour: 21 },
];

/**
 * Saturday 16:00-21:00 and Sunday 06:00-11:00: only Jordan can work either,
 * and doing both leaves 9 hours between them against the venue's 10-hour
 * rest rule. The solver fills one and leaves the other open with that reason
 * on screen, which is the product's whole point in one shift.
 */
export const NEAR_BREACH =
  'Only Jordan can work the Saturday close and the Sunday open; doing both leaves 9h rest against a 10h rule.';

export interface DemoPlan {
  weeks: string[];
  shifts: { date: string; startHour: number; endHour: number }[];
  availability: { staff: number; date: string; from: number; to: number }[];
}

/** What the seed lays down for two weeks from `firstMonday`. Pure. */
export function planDemo(firstMonday: LocalDateParts): DemoPlan {
  const plan: DemoPlan = { weeks: [], shifts: [], availability: [] };
  for (let week = 0; week < 2; week += 1) {
    const monday = addLocalDays(firstMonday, week * 7);
    plan.weeks.push(formatLocalDate(monday));
    for (let d = 0; d < 7; d += 1) {
      const date = formatLocalDate(addLocalDays(monday, d));
      for (const s of SHIFT_PATTERN) plan.shifts.push({ date, ...s });
      DEMO_STAFF.forEach((member, staff) => {
        for (const w of member.availability) {
          if (w.day === d)
            plan.availability.push({ staff, date, from: w.from, to: w.to });
        }
      });
    }
  }
  return plan;
}

const emailOf = (m: DemoStaff) =>
  `${m.firstName.toLowerCase()}.${m.lastName.toLowerCase()}@laneway.test`;

async function seed(): Promise<void> {
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.DEMO_SEED_ALLOW_PRODUCTION !== 'yes'
  ) {
    throw new Error(
      'Refusing to seed with NODE_ENV=production: this deletes and rebuilds a workspace. Set DEMO_SEED_ALLOW_PRODUCTION=yes only if you mean it.',
    );
  }
  const password = process.env.DEMO_PASSWORD;
  if (!isStrongPassword(password)) {
    throw new Error(`Set DEMO_PASSWORD. ${PASSWORD_RULE_MESSAGE}`);
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const plan = planDemo(nextVenueMonday(TIMEZONE));

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // --- Reset ------------------------------------------------------------
    // profiles.company_id is ON DELETE SET NULL, so the demo venue's people
    // go first; deleting the company then cascades to its shifts, rosters
    // and the rest. Nothing outside the demo venue is deleted.
    const old = await client.query<{ company_id: string | null }>(
      'SELECT company_id FROM profiles WHERE email = $1',
      [DEMO_OWNER_EMAIL],
    );
    const oldCompany = old.rows[0]?.company_id ?? null;
    if (oldCompany) {
      await client.query('DELETE FROM profiles WHERE company_id = $1', [
        oldCompany,
      ]);
      await client.query('DELETE FROM companies WHERE id = $1', [oldCompany]);
    }
    // Only the demo venue is ever deleted. If one of its staff addresses is
    // held by someone in another workspace (say a hand-made local venue),
    // stop and say so rather than touching that workspace.
    const taken = await client.query<{ email: string }>(
      'SELECT email FROM profiles WHERE email = ANY($1::text[])',
      [[DEMO_OWNER_EMAIL, ...DEMO_STAFF.map(emailOf)]],
    );
    if (taken.rows.length > 0) {
      throw new Error(
        `These demo addresses belong to another workspace, so nothing was changed: ${taken.rows
          .map((r) => r.email)
          .join(', ')}. Remove them there first.`,
      );
    }

    // --- Venue and owner --------------------------------------------------
    const company = await client.query<{ id: string }>(
      `INSERT INTO companies (name, plan, trial_ends_at, subscription_status)
       VALUES ($1, 'trial', now() + interval '14 days', 'trialing')
       RETURNING id`,
      [DEMO_VENUE],
    );
    const companyId = company.rows[0].id;
    await client.query(
      `INSERT INTO company_settings (company_id, timezone) VALUES ($1, $2)
       ON CONFLICT (company_id) DO UPDATE SET timezone = EXCLUDED.timezone`,
      [companyId, TIMEZONE],
    );
    const owner = await client.query<{ id: string }>(
      `INSERT INTO profiles
         (email, password_hash, first_name, last_name, role, employment_type, company_id)
       VALUES ($1, $2, 'Dana', 'Reyes', 'admin', 'full-time', $3)
       RETURNING id`,
      [DEMO_OWNER_EMAIL, passwordHash, companyId],
    );
    const ownerId = owner.rows[0].id;

    // --- Staff (all sign in with the same demo password) -----------------
    const staffIds: string[] = [];
    for (const m of DEMO_STAFF) {
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO profiles
           (email, password_hash, first_name, last_name, role, employment_type, company_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [
          emailOf(m),
          passwordHash,
          m.firstName,
          m.lastName,
          m.role,
          m.employmentType,
          companyId,
        ],
      );
      staffIds.push(rows[0].id);
    }

    const at = (date: string, hour: number) => {
      const [year, month, day] = date.split('-').map(Number);
      return venueInstant(TIMEZONE, { year, month, day }, hour).toISOString();
    };

    for (const a of plan.availability) {
      await client.query(
        `INSERT INTO availabilities (employee_id, company_id, start, "end", full_day, repeat)
         VALUES ($1, $2, $3, $4, false, 'None')`,
        [staffIds[a.staff], companyId, at(a.date, a.from), at(a.date, a.to)],
      );
    }

    // --- Open shifts, one roster row per day -------------------------------
    const rosterIds = new Map<string, number>();
    for (const s of plan.shifts) {
      let rosterId = rosterIds.get(s.date);
      if (rosterId === undefined) {
        const r = await client.query<{ id: number }>(
          `INSERT INTO rosters (date, roster_name, company_id, created_by)
           VALUES ($1, $2, $3, $4) RETURNING id`,
          [s.date, `${DEMO_VENUE}, ${s.date}`, companyId, ownerId],
        );
        rosterId = r.rows[0].id;
        rosterIds.set(s.date, rosterId);
      }
      await client.query(
        `INSERT INTO shifts
           (employee_id, company_id, roster_id, time_start, time_end, location, role_tag, date, created_by)
         VALUES (NULL, $1, $2, $3, $4, '', 'employee', $5, $6)`,
        [
          companyId,
          rosterId,
          at(s.date, s.startHour),
          at(s.date, s.endHour),
          s.date,
          ownerId,
        ],
      );
    }

    await client.query('COMMIT');
    console.log(`Demo venue "${DEMO_VENUE}" is ready.`);
    console.log(
      `  ${DEMO_STAFF.length} staff, ${plan.availability.length} availability windows`,
    );
    console.log(
      `  ${plan.shifts.length} open shifts: weeks of ${plan.weeks.join(' and ')}`,
    );
    console.log(
      `  Sign in as ${DEMO_OWNER_EMAIL} with the DEMO_PASSWORD you set.`,
    );
    console.log(`  Near-breach to show: ${NEAR_BREACH}`);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  // The seed only writes to Postgres. The shared database module opens a Redis
  // client on import, so close it straight away rather than print connection
  // errors when Redis isn't running.
  redis.on('error', () => undefined);
  redis.disconnect();
  seed()
    .then(() => pool.end())
    .then(() => process.exit(0))
    .catch((err: unknown) => {
      console.error(
        'Seeding failed:',
        err instanceof Error ? err.message : err,
      );
      process.exit(1);
    });
}
