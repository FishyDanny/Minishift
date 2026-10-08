/**
 * The audit trail's SQL (#4) against a real database: the filters, the keyset
 * paging, the name lookup and the retention purge. The append-only guard
 * itself is tested in tenant-rls.test.ts beside the other table rules.
 */
import type pg from 'pg';
import {
  createTestDatabase,
  describeWithDb,
  loadWithPool,
  type TestDatabase,
} from './helpers/database';

type Repo = typeof import('../../src/data-access/audit.repository');

/** The seeded events are all before this; an event the test writes with now() is not. */
const SEEDED_UNTIL = '2026-10-06T00:00:00Z';

describeWithDb('audit repository', () => {
  let db: TestDatabase;
  let pool: pg.Pool;
  let repo: Repo;
  let co: string;
  let other: string;
  let ann: string;
  let ben: string;

  /** Inserts an event with a chosen time, which the repository never lets you do. */
  const seed = async (over: {
    company?: string;
    type?: string;
    actor?: string | null;
    subject?: string | null;
    shiftId?: number | null;
    at: string;
  }): Promise<number> => {
    const res = await pool.query<{ id: string }>(
      `INSERT INTO shift_audit_events
         (company_id, occurred_at, event_type, actor_kind, actor_id, actor_label,
          subject_employee_id, shift_id)
       VALUES ($1, $2, $3, 'user', $4, 'Someone', $5, $6) RETURNING id`,
      [
        over.company ?? co,
        over.at,
        over.type ?? 'shift.created',
        over.actor ?? null,
        over.subject ?? null,
        over.shiftId ?? null,
      ],
    );
    return Number(res.rows[0].id);
  };

  beforeAll(async () => {
    db = await createTestDatabase('minishift_audit_test');
    await db.migrate();
    pool = db.pool;
    // tests/setup.ts replaces this module with a fake for every other suite,
    // so ask for the real one.
    repo = await loadWithPool(pool, async () =>
      jest.requireActual<Repo>('../../src/data-access/audit.repository'),
    );
    const c = await pool.query<{ id: string }>(
      "INSERT INTO companies (name) VALUES ('A'), ('B') RETURNING id",
    );
    co = c.rows[0].id;
    other = c.rows[1].id;
    const person = async (email: string, company: string, first: string) =>
      (
        await pool.query<{ id: string }>(
          `INSERT INTO profiles (email, password_hash, company_id, first_name, last_name)
           VALUES ($1, 'x', $2, $3, 'Lee') RETURNING id`,
          [email, company, first],
        )
      ).rows[0].id;
    ann = await person('ann@a.test', co, 'Ann');
    ben = await person('ben@a.test', co, 'Ben');
  }, 60000);

  afterAll(async () => {
    await db?.drop();
  });

  it('writes an event and reads it back with numeric ids and its detail', async () => {
    const id = await repo.insertAuditEvent({
      companyId: co,
      eventType: 'shift.updated',
      actorKind: 'user',
      actorId: ann,
      actorLabel: 'Ann Lee',
      subjectEmployeeId: ben,
      subjectLabel: 'Ben Lee',
      shiftId: 900,
      rosterId: null,
      tradeId: null,
      detail: { changes: [{ field: 'end', from: 'a', to: 'b' }] },
    });
    const [event] = await repo.listAuditEvents(co, { shiftId: 900 }, null, 5);
    expect(event.id).toBe(id);
    expect(event.shiftId).toBe(900);
    expect(event.subjectLabel).toBe('Ben Lee');
    expect(event.detail).toEqual({
      changes: [{ field: 'end', from: 'a', to: 'b' }],
    });
  });

  it('reads profile names for the company only', async () => {
    const labels = await repo.getProfileLabels(co, [ann, ben]);
    expect(labels.get(ann)).toBe('Ann Lee');
    expect((await repo.getProfileLabels(other, [ann])).size).toBe(0);
  });

  describe('listAuditEvents', () => {
    let ids: number[];

    beforeAll(async () => {
      ids = [
        await seed({ at: '2026-10-01T00:00:00Z', shiftId: 1, subject: ann }),
        await seed({
          at: '2026-10-02T00:00:00Z',
          type: 'shift.assigned',
          shiftId: 1,
          subject: ben,
        }),
        await seed({
          at: '2026-10-03T00:00:00Z',
          type: 'trade.approved',
          actor: ben,
        }),
        await seed({
          at: '2026-10-04T00:00:00Z',
          type: 'shift.deleted',
          shiftId: 2,
        }),
        await seed({ at: '2026-10-05T00:00:00Z', company: other }),
      ];
    });

    const list = (filter: Parameters<Repo['listAuditEvents']>[1], limit = 50) =>
      repo.listAuditEvents(co, { to: SEEDED_UNTIL, ...filter }, null, limit);

    it('is the company’s events only, newest first', async () => {
      const events = await list({});
      expect(events.map((e) => e.id)).toEqual([ids[3], ids[2], ids[1], ids[0]]);
    });

    it('filters by type, by shift, by person and by date', async () => {
      expect(await list({ types: ['shift.assigned'] })).toHaveLength(1);
      expect(await list({ shiftId: 1 })).toHaveLength(2);
      // About Ben (the assignment) or done by him (the trade).
      expect((await list({ employeeId: ben })).map((e) => e.id).sort()).toEqual(
        [ids[1], ids[2]].sort(),
      );
      const ranged = await list({
        from: '2026-10-02T00:00:00Z',
        to: '2026-10-04T00:00:00Z',
      });
      expect(ranged.map((e) => e.id)).toEqual([ids[2], ids[1]]);
    });

    it('pages without skipping or repeating a row', async () => {
      const seen: number[] = [];
      let cursor: { occurredAt: string; id: number } | null = null;
      for (let page = 0; page < 6; page += 1) {
        const events: Awaited<ReturnType<Repo['listAuditEvents']>> =
          await repo.listAuditEvents(co, { to: SEEDED_UNTIL }, cursor, 3);
        if (events.length === 0) break;
        seen.push(...events.map((e) => e.id));
        const last = events[events.length - 1];
        cursor = { occurredAt: last.occurredAt, id: last.id };
      }
      expect(seen).toEqual([ids[3], ids[2], ids[1], ids[0]]);
    });
  });

  describe('purgeAuditEventsBefore', () => {
    it('deletes only older events, a batch at a time, across companies', async () => {
      const oldA = await seed({ at: '2001-01-01T00:00:00Z' });
      const oldB = await seed({ at: '2001-01-02T00:00:00Z', company: other });
      const oldC = await seed({ at: '2001-01-03T00:00:00Z' });
      const cutoff = new Date('2002-01-01T00:00:00Z');

      expect(await repo.purgeAuditEventsBefore(cutoff, 2)).toBe(2);
      expect(await repo.purgeAuditEventsBefore(cutoff, 2)).toBe(1);
      expect(await repo.purgeAuditEventsBefore(cutoff, 2)).toBe(0);

      const left = await pool.query(
        'SELECT 1 FROM shift_audit_events WHERE id = ANY($1)',
        [[oldA, oldB, oldC]],
      );
      expect(left.rowCount).toBe(0);
      // Newer events are untouched.
      expect(
        (await repo.listAuditEvents(co, {}, null, 50)).length,
      ).toBeGreaterThan(0);
    });

    it('does not leave deletes open to everyone: the purge flag lives only in its transaction', async () => {
      await repo.purgeAuditEventsBefore(new Date('2000-01-01T00:00:00Z'), 1);
      await expect(
        pool.query('DELETE FROM shift_audit_events'),
      ).rejects.toThrow(/append-only/);
    });
  });
});
