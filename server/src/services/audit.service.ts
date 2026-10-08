import type {
  AuditActor,
  AuditDetail,
  AuditEventInput,
} from '../../../shared/types/audit.types';
import {
  getProfileLabels,
  insertAuditEvent,
} from '../data-access/audit.repository';
import {
  getShiftAssignees,
  getShiftById,
} from '../data-access/shift.repository';
import { logger } from '../utils/logger';
import { SYSTEM_ACTOR } from '../utils/audit-actor';
import {
  diffShift,
  shiftDetail,
  snapshotOf,
  type ShiftRowLike,
  type ShiftSnapshot,
} from '../utils/shift-diff';

/** An event that has been stored, as a listener sees it. */
export interface RecordedAuditEvent extends AuditEventInput {
  id: number;
  actor: AuditActor;
}

export type AuditListener = (_event: RecordedAuditEvent) => Promise<void>;

/** Detail ids whose person's name is copied next to them, as a label. */
const LABELLED_DETAIL_IDS: Readonly<Record<string, string>> = {
  fromEmployeeId: 'fromLabel',
  toEmployeeId: 'toLabel',
  ownerId: 'ownerLabel',
  offeringEmployeeId: 'offeringLabel',
};

const listeners: AuditListener[] = [];

const asNumber = (value: number | string | null | undefined): number | null =>
  value === null || value === undefined ? null : Number(value);

/**
 * The one place a shift-lifecycle event is written, and the one place anything
 * that reacts to such an event hangs off (the notifications centre, Phase 5).
 *
 * The guarantee: `record` is awaited by the caller after the business write has
 * committed, writes the row, then awaits each listener, and **never throws**.
 * A failure is logged at error level and the shift change stands, as a failed
 * publish email never undoes a publish. The cost is that a database outage at
 * that instant loses the event; making it strict would need the write and the
 * event in one transaction, which the repositories do not share today.
 */
export class AuditService {
  /** Registers a function to run after each event is stored. */
  static onRecorded(listener: AuditListener): void {
    listeners.push(listener);
  }

  /** Removes every listener (tests). */
  static clearListeners(): void {
    listeners.length = 0;
  }

  static async record(input: AuditEventInput): Promise<void> {
    try {
      const actor = input.actor ?? SYSTEM_ACTOR;
      const detail: AuditDetail = { ...(input.detail ?? {}) };

      // Copy names onto the row, so it still reads after someone leaves.
      const ids = new Set<string>();
      if (actor.profileId) ids.add(actor.profileId);
      if (input.subjectEmployeeId) ids.add(input.subjectEmployeeId);
      for (const key of Object.keys(LABELLED_DETAIL_IDS)) {
        const value = detail[key];
        if (typeof value === 'string') ids.add(value);
      }
      const labels = await getProfileLabels(input.companyId, Array.from(ids));
      for (const [key, labelKey] of Object.entries(LABELLED_DETAIL_IDS)) {
        const value = detail[key];
        if (typeof value === 'string') {
          detail[labelKey] = labels.get(value) ?? 'Unknown';
        }
      }

      const id = await insertAuditEvent({
        companyId: input.companyId,
        eventType: input.type,
        actorKind: actor.kind,
        actorId: actor.profileId,
        actorLabel: AuditService.actorLabel(actor, labels),
        subjectEmployeeId: input.subjectEmployeeId ?? null,
        subjectLabel: input.subjectEmployeeId
          ? (labels.get(input.subjectEmployeeId) ?? 'Unknown')
          : null,
        shiftId: asNumber(input.shiftId),
        rosterId: asNumber(input.rosterId),
        tradeId: input.tradeId ?? null,
        detail,
      });

      for (const listener of listeners) {
        try {
          await listener({ ...input, actor, id });
        } catch (err) {
          logger.error(
            { err, type: input.type },
            'audit listener failed; the event is stored',
          );
        }
      }
    } catch (err) {
      logger.error(
        { err, companyId: input.companyId, type: input.type },
        'audit event not written',
      );
    }
  }

  private static actorLabel(
    actor: AuditActor,
    labels: Map<string, string>,
  ): string {
    if (actor.kind === 'user') {
      return (actor.profileId && labels.get(actor.profileId)) || 'Unknown';
    }
    if (actor.kind === 'solver') return 'Auto-scheduler';
    if (actor.kind === 'api_key') {
      return `API key ${(actor.apiKeyId ?? '').slice(0, 8)}`.trim();
    }
    return 'System';
  }

  /**
   * A shift as it is now, for comparing after an edit or recording a delete.
   * Best effort: null when it cannot be read, because an audit snapshot must
   * never be the reason a shift change fails.
   */
  static async shiftSnapshot(
    shiftId: number | string,
  ): Promise<ShiftSnapshot | null> {
    try {
      return snapshotOf(await getShiftById(Number(shiftId)));
    } catch {
      return null;
    }
  }

  /** A snapshot of a repository row, or null if the row is not usable. */
  private static tryRow(
    row: ShiftRowLike | null | undefined,
  ): ShiftSnapshot | null {
    try {
      return row ? snapshotOf(row) : null;
    } catch {
      return null;
    }
  }

  /** `shift.created` for the row an insert returned. Never throws. */
  static async shiftCreated(
    row: ShiftRowLike | null | undefined,
    rosterId: number | string | null,
    actor: AuditActor | null,
  ): Promise<void> {
    const snapshot = AuditService.tryRow(row);
    if (snapshot)
      await AuditService.recordShiftCreated(snapshot, rosterId, actor);
  }

  /** The events an edit produced, from the snapshot before and the row after. */
  static async shiftEdited(
    before: ShiftSnapshot | null,
    row: ShiftRowLike | null | undefined,
    actor: AuditActor | null,
  ): Promise<void> {
    const after = AuditService.tryRow(row);
    if (before && after)
      await AuditService.recordShiftEdit(before, after, actor);
  }

  /** `shift.deleted` from the snapshot taken before the delete. */
  static async shiftDeleted(
    before: ShiftSnapshot | null,
    actor: AuditActor | null,
  ): Promise<void> {
    if (before) await AuditService.recordShiftDeleted(before, actor);
  }

  /** Who holds each of these shifts now. Empty if it cannot be read. */
  static async assigneesOf(
    ids: ReadonlyArray<number>,
  ): Promise<Map<string, { employeeId: string | null; companyId: string }>> {
    try {
      const rows = await getShiftAssignees(ids);
      return new Map(
        rows.map((r) => [
          String(r.id),
          { employeeId: r.employee_id, companyId: r.company_id },
        ]),
      );
    } catch {
      return new Map();
    }
  }

  /**
   * The events an edit produced: an assignee change is `shift.assigned` or
   * `shift.unassigned`, a change to cancelled is `shift.cancelled`, and any
   * other change to when, what or where is `shift.updated` with each field.
   */
  static async recordShiftEdit(
    before: ShiftSnapshot,
    after: ShiftSnapshot,
    actor: AuditActor | null,
  ): Promise<void> {
    const diff = diffShift(before, after);
    const base = { companyId: after.companyId, actor, shiftId: after.id };
    if (diff.assigneeChanged) {
      await AuditService.record({
        ...base,
        type: diff.to ? 'shift.assigned' : 'shift.unassigned',
        subjectEmployeeId: diff.to ?? diff.from,
        detail: {
          fromEmployeeId: diff.from,
          toEmployeeId: diff.to,
          start: after.start,
          end: after.end,
          source: 'edit',
        },
      });
    }
    if (diff.cancelled) {
      await AuditService.record({
        ...base,
        type: 'shift.cancelled',
        subjectEmployeeId: after.employeeId,
        detail: { start: after.start, end: after.end },
      });
    }
    const otherChanges = diff.changes.filter(
      (c) => !(diff.cancelled && c.field === 'status'),
    );
    if (otherChanges.length > 0) {
      await AuditService.record({
        ...base,
        type: 'shift.updated',
        subjectEmployeeId: after.employeeId,
        detail: {
          changes: otherChanges.map((c) => ({
            field: c.field,
            from: c.from,
            to: c.to,
          })),
        },
      });
    }
  }

  /** `shift.created` for a new shift row. */
  static async recordShiftCreated(
    snapshot: ShiftSnapshot,
    rosterId: number | string | null,
    actor: AuditActor | null,
  ): Promise<void> {
    await AuditService.record({
      companyId: snapshot.companyId,
      type: 'shift.created',
      actor,
      shiftId: snapshot.id,
      rosterId,
      detail: shiftDetail(snapshot),
    });
  }

  /** `shift.deleted`, with what the shift was, since the row is gone. */
  static async recordShiftDeleted(
    snapshot: ShiftSnapshot,
    actor: AuditActor | null,
  ): Promise<void> {
    await AuditService.record({
      companyId: snapshot.companyId,
      type: 'shift.deleted',
      actor,
      shiftId: snapshot.id,
      subjectEmployeeId: snapshot.employeeId,
      detail: shiftDetail(snapshot),
    });
  }
}
