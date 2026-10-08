import type {
  Timecard,
  TimecardFlag,
} from '../../../shared/types/timecard.types';
import { Role } from '../../../shared/types/user.types';
import * as repo from '../data-access/timecard.repository';
import { getCompanySettings } from '../data-access/settings.repository';
import { badRequest, conflict, forbidden, notFound } from '../utils/errors';
import { toCsv } from '../utils/csv';
import { logger } from '../utils/logger';
import {
  addLocalDays,
  parseLocalDate,
  venueInstant,
  venueStamp,
} from '../utils/venue-time';
import {
  complianceFlags,
  deviationFlags,
  isStaleOpen,
  matchRosteredShift,
  paidHours,
  roundMinutes,
  workedMinutes,
} from '../utils/timecard-rules';

/**
 * Timecards (#9): clock in and out, a manager's corrections and decisions,
 * and the payroll export. Nothing here writes shifts, so the roster's
 * compliance gate (AssignmentComplianceService) is untouched; worked time
 * over a limit is flagged with the same rules and never refused. The company
 * and the person always come from the session's Actor, never from a request.
 */

/** The signed-in person doing something to a timecard. */
export interface Actor {
  id: string;
  name: string;
  companyId: string;
  role: Role;
}

const DAY_MS = 86_400_000;
/** Most days one payroll export may cover. */
export const MAX_EXPORT_DAYS = 62;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isManager = (a: Actor): boolean =>
  a.role === Role.Manager || a.role === Role.Admin;

const reasonOf = (
  value: unknown,
  required: boolean,
  what: string,
): string | null => {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text === '' && required)
    throw badRequest(`A reason is required to ${what}`);
  if (text.length > 500)
    throw badRequest('The reason is at most 500 characters');
  return text === '' ? null : text;
};

const parseInstant = (value: unknown, label: string): Date => {
  const d = typeof value === 'string' ? new Date(value) : new Date(Number.NaN);
  if (Number.isNaN(d.getTime()))
    throw badRequest(`${label} must be a date and time`);
  return d;
};

const snapshot = (card: Timecard) => ({
  clockInAt: card.clockInAt,
  clockOutAt: card.clockOutAt,
  breakMinutes: card.breakMinutes,
  status: card.status,
  flags: card.flags,
});

export class TimecardService {
  /** Who is clocked in, from the server's own record. */
  static myOpenCard(actor: Actor): Promise<Timecard | null> {
    return repo.getOpenCard(actor.companyId, actor.id);
  }

  /** Clock in now. The time is the server's: the request carries no time at all. */
  static async clockIn(
    actor: Actor,
    now: Date = new Date(),
  ): Promise<Timecard> {
    const slots = await repo.getRosteredSlots(
      actor.companyId,
      actor.id,
      new Date(now.getTime() - DAY_MS),
      new Date(now.getTime() + DAY_MS),
    );
    const slot = matchRosteredShift(now, slots);
    let card: Timecard | null;
    try {
      card = await repo.insertCard({
        companyId: actor.companyId,
        employeeId: actor.id,
        employeeName: actor.name,
        shiftId: slot ? slot.id : null,
        shiftSnapshot: slot
          ? {
              start: slot.start.toISOString(),
              end: slot.end.toISOString(),
              roleTag: slot.roleTag,
            }
          : null,
        clockInAt: now,
        clockOutAt: null,
        breakMinutes: 0,
        status: 'open',
        source: 'self',
        flags: deviationFlags(now, null, slot),
      });
    } catch (err) {
      // The unique index on one open card per person is what stops a double tap.
      if ((err as { code?: string }).code === '23505')
        throw conflict('You are already clocked in');
      throw err;
    }
    const created = card as Timecard;
    await repo.insertEvent({
      companyId: actor.companyId,
      timecardId: created.id,
      type: 'clocked_in',
      actor,
      reason: null,
      before: null,
      after: snapshot(created),
    });
    return created;
  }

  /** Clock out now, with the server's clock. Flags the card; never refuses. */
  static async clockOut(
    actor: Actor,
    note: unknown,
    now: Date = new Date(),
  ): Promise<Timecard> {
    const open = await repo.getOpenCard(actor.companyId, actor.id);
    if (!open) throw conflict('You are not clocked in');
    const text = reasonOf(note, false, 'add a note');
    const flags = await TimecardService.flagsFor(
      actor.companyId,
      open,
      new Date(open.clockInAt),
      now,
      open.flags,
    );
    const closed = await repo.closeCard(
      actor.companyId,
      open.id,
      now,
      text,
      flags,
    );
    if (!closed) throw conflict('You are not clocked in');
    await repo.insertEvent({
      companyId: actor.companyId,
      timecardId: closed.id,
      type: 'clocked_out',
      actor,
      reason: text,
      before: snapshot(open),
      after: snapshot(closed),
    });
    return closed;
  }

  /** The flags a card should carry: roster deviation, venue limits, edits. */
  private static async flagsFor(
    companyId: string,
    card: Timecard,
    clockIn: Date,
    clockOut: Date,
    carried: ReadonlyArray<TimecardFlag>,
  ): Promise<TimecardFlag[]> {
    const settings = await getCompanySettings(companyId);
    const keep = carried.filter(
      (f) => f === 'manual' || f === 'edited' || f === 'unrostered',
    );
    const slots = card.employeeId
      ? await repo.getRosteredSlots(
          companyId,
          card.employeeId,
          new Date(clockIn.getTime() - DAY_MS),
          new Date(clockOut.getTime() + DAY_MS),
        )
      : [];
    const slot = matchRosteredShift(clockIn, slots);
    const deviation = keep.includes('unrostered')
      ? []
      : deviationFlags(clockIn, clockOut, slot).filter(
          (f) => f !== 'unrostered',
        );
    const others = card.employeeId
      ? await repo.getWorkedIntervals(
          companyId,
          card.employeeId,
          new Date(clockIn.getTime() - 35 * DAY_MS),
          new Date(clockIn.getTime() + 35 * DAY_MS),
          card.id,
        )
      : [];
    const limits = complianceFlags(
      { start: clockIn, end: clockOut },
      others,
      settings,
    );
    return Array.from(new Set([...keep, ...deviation, ...limits]));
  }

  static async listMine(actor: Actor, limit = 60): Promise<Timecard[]> {
    return this.stale(
      await repo.listCards(actor.companyId, { employeeId: actor.id }, limit),
    );
  }

  /** Managers and the owner: everyone's cards, optionally by status and dates. */
  static async listForManager(
    actor: Actor,
    q: { status?: unknown; from?: unknown; to?: unknown },
  ): Promise<Timecard[]> {
    if (!isManager(actor)) throw forbidden();
    const status = ['open', 'pending', 'approved', 'rejected'].includes(
      String(q.status),
    )
      ? (String(q.status) as Timecard['status'])
      : undefined;
    const tz = (await getCompanySettings(actor.companyId)).timezone;
    const range = TimecardService.range(q.from, q.to, tz, false);
    return this.stale(
      await repo.listCards(actor.companyId, { status, ...range }, 200),
    );
  }

  /** Marks an open card past the stale limit. It is shown, never closed for the person. */
  private static stale(cards: Timecard[], now: Date = new Date()): Timecard[] {
    return cards.map((c) =>
      c.status === 'open' &&
      isStaleOpen(new Date(c.clockInAt), now) &&
      !c.flags.includes('stale_open')
        ? { ...c, flags: [...c.flags, 'stale_open' as const] }
        : c,
    );
  }

  private static range(
    from: unknown,
    to: unknown,
    tz: string,
    required: boolean,
  ): { from?: Date; to?: Date } {
    const a = typeof from === 'string' ? parseLocalDate(from) : null;
    const b = typeof to === 'string' ? parseLocalDate(to) : null;
    if ((required && (!a || !b)) || (from && !a) || (to && !b))
      throw badRequest('Dates must look like 2026-10-05');
    return {
      from: a ? venueInstant(tz, a) : undefined,
      to: b ? venueInstant(tz, addLocalDays(b, 1)) : undefined,
    };
  }

  /** A manager corrects a card's working times. A reason is always required. */
  static async edit(
    actor: Actor,
    id: string,
    body: {
      clockInAt?: unknown;
      clockOutAt?: unknown;
      breakMinutes?: unknown;
      reason?: unknown;
    },
  ): Promise<Timecard> {
    if (!isManager(actor)) throw forbidden();
    const reason = reasonOf(body.reason, true, 'edit a timecard');
    const card = await TimecardService.mine(actor, id);
    if (card.status === 'open')
      throw conflict('Wait for the person to clock out, or edit after they do');
    if (card.status === 'approved')
      throw conflict('Reopen an approved timecard before editing it');
    if (card.exported)
      throw conflict('This timecard was exported and is locked');
    const clockIn =
      body.clockInAt === undefined
        ? new Date(card.clockInAt)
        : parseInstant(body.clockInAt, 'clockInAt');
    const clockOut =
      body.clockOutAt === undefined
        ? new Date(card.clockOutAt as string)
        : parseInstant(body.clockOutAt, 'clockOutAt');
    const breakMinutes =
      body.breakMinutes === undefined
        ? card.breakMinutes
        : Number(body.breakMinutes);
    if (!(clockOut > clockIn))
      throw badRequest('The end must be after the start');
    if (
      !Number.isInteger(breakMinutes) ||
      breakMinutes < 0 ||
      breakMinutes > 600
    )
      throw badRequest('The break must be 0 to 600 minutes');
    const flags = await TimecardService.flagsFor(
      actor.companyId,
      card,
      clockIn,
      clockOut,
      [...card.flags, 'edited'],
    );
    const updated = await repo.updateCard(actor.companyId, id, {
      clockInAt: clockIn,
      clockOutAt: clockOut,
      breakMinutes,
      flags,
    });
    if (!updated) throw conflict('This timecard can no longer be edited');
    await repo.insertEvent({
      companyId: actor.companyId,
      timecardId: id,
      type: 'edited',
      actor,
      reason,
      before: snapshot(card),
      after: snapshot(updated),
    });
    return updated;
  }

  /** Approve, only from pending. Flagged cards need a reason; nobody approves their own unless the owner. */
  static async approve(
    actor: Actor,
    id: string,
    reasonIn: unknown,
  ): Promise<Timecard> {
    if (!isManager(actor)) throw forbidden();
    const card = await TimecardService.mine(actor, id);
    if (card.status !== 'pending')
      throw conflict('Only a pending timecard can be approved');
    if (card.employeeId === actor.id && actor.role !== Role.Admin)
      throw forbidden('You cannot approve your own timecard');
    const reason = reasonOf(
      reasonIn,
      card.flags.length > 0,
      'approve a flagged timecard',
    );
    const done = await repo.decideCard(
      actor.companyId,
      id,
      'pending',
      'approved',
      actor,
      reason,
    );
    if (!done) throw conflict('This timecard is no longer pending');
    await repo.insertEvent({
      companyId: actor.companyId,
      timecardId: id,
      type: 'approved',
      actor,
      reason,
      before: snapshot(card),
      after: snapshot(done),
    });
    return done;
  }

  static async reject(
    actor: Actor,
    id: string,
    reasonIn: unknown,
  ): Promise<Timecard> {
    if (!isManager(actor)) throw forbidden();
    const reason = reasonOf(reasonIn, true, 'reject a timecard');
    const card = await TimecardService.mine(actor, id);
    const done = await repo.decideCard(
      actor.companyId,
      id,
      'pending',
      'rejected',
      actor,
      reason,
    );
    if (!done) throw conflict('Only a pending timecard can be rejected');
    await repo.insertEvent({
      companyId: actor.companyId,
      timecardId: id,
      type: 'rejected',
      actor,
      reason,
      before: snapshot(card),
      after: snapshot(done),
    });
    return done;
  }

  /** The owner reopens an approved, unexported card for correction. */
  static async reopen(
    actor: Actor,
    id: string,
    reasonIn: unknown,
  ): Promise<Timecard> {
    if (actor.role !== Role.Admin)
      throw forbidden('Only the owner can reopen an approved timecard');
    const reason = reasonOf(reasonIn, true, 'reopen a timecard');
    const card = await TimecardService.mine(actor, id);
    const done = await repo.decideCard(
      actor.companyId,
      id,
      'approved',
      'pending',
      null,
      null,
    );
    if (!done)
      throw conflict('Only an approved, unexported timecard can be reopened');
    await repo.insertEvent({
      companyId: actor.companyId,
      timecardId: id,
      type: 'reopened',
      actor,
      reason,
      before: snapshot(card),
      after: snapshot(done),
    });
    return done;
  }

  private static async mine(actor: Actor, id: string): Promise<Timecard> {
    // A malformed id and another company's id answer the same 404.
    const card = UUID.test(id) ? await repo.getCard(actor.companyId, id) : null;
    if (!card) throw notFound('No such timecard');
    return card;
  }

  /**
   * Approved, not yet exported cards that started in [from, to] as generic
   * payroll CSV: raw and paid hours side by side, rounding applied to paid
   * hours only. No pay, no penalty rates, no award logic. `commit` locks the
   * cards in a batch; without it nothing changes (a preview).
   */
  static async exportCsv(
    actor: Actor,
    q: { from?: unknown; to?: unknown },
    commit: boolean,
  ): Promise<{ csv: string; rowCount: number; filename: string }> {
    if (!isManager(actor)) throw forbidden();
    const settings = await getCompanySettings(actor.companyId);
    const { from, to } = TimecardService.range(
      q.from,
      q.to,
      settings.timezone,
      true,
    );
    if (
      !from ||
      !to ||
      (to.getTime() - from.getTime()) / DAY_MS > MAX_EXPORT_DAYS + 1
    )
      throw badRequest(`Choose at most ${MAX_EXPORT_DAYS} days at a time`);
    const [cards, rounding] = await Promise.all([
      repo.listExportable(actor.companyId, from, to),
      repo.getRoundingMinutes(actor.companyId),
    ]);
    const rows = cards.map((c) => {
      const raw = c.workedMinutes ?? 0;
      return { c, raw, paid: roundMinutes(raw, rounding) };
    });
    if (commit && rows.length > 0) {
      await repo.createExportBatch(
        actor.companyId,
        actor,
        String(q.from),
        String(q.to),
        rows.map((r) => r.c.id),
        rows.reduce((n, r) => n + r.paid, 0),
        rounding,
      );
      logger.info(
        { companyId: actor.companyId, userId: actor.id, rowCount: rows.length },
        'timecards exported as csv',
      );
    }
    const tz = settings.timezone;
    const csv = toCsv(
      [
        'Employee',
        'Date',
        'Start',
        'End',
        'Unpaid break (min)',
        'Raw hours',
        'Paid hours',
        'Rounding (min)',
        'Flags',
        'Approved by',
        'Approved at',
        'Timecard ID',
      ],
      rows.map(({ c, raw, paid }) => [
        c.employeeName,
        venueStamp(c.clockInAt, tz).slice(0, 10),
        venueStamp(c.clockInAt, tz).slice(11, 16),
        venueStamp(c.clockOutAt as string, tz).slice(11, 16),
        c.breakMinutes,
        paidHours(raw),
        paidHours(paid),
        rounding,
        c.flags.join('; '),
        c.decidedByName,
        c.decidedAt ? venueStamp(c.decidedAt, tz) : null,
        c.id,
      ]),
    );
    return {
      csv,
      rowCount: rows.length,
      filename: `timecards-${String(q.from)}-to-${String(q.to)}.csv`,
    };
  }
}

export { workedMinutes };
