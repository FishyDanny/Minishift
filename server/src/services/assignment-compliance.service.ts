import type { Shift } from '../../../shared/types/shift.types';
import type { ComplianceResult } from '../types/compliance.types';
import {
  ComplianceService,
  type ComplianceContext,
} from './compliance.service';
import { getScheduledShiftsByEmployee } from '../data-access/shift.repository';
import { AppError } from '../utils/errors';

/**
 * The one labour-law gate for every write that puts a shift on someone's
 * roster:
 *
 *   - a manual assignment (`PATCH /shifts/assignShift`, also a bid award)
 *   - a bulk assignment (`PATCH /shifts/bulk-assign`, also the MCP tool)
 *   - an edit to an assigned shift's times, assignee or status
 *   - a trade, when it is offered and again when a manager approves it
 *
 * Each asks ComplianceService.checkShiftCompliance the same question: with
 * this shift on the person's roster, do they stay inside the venue's daily
 * cap, monthly cap and minimum rest between days? No rule logic lives here;
 * this only decides which shifts make up "the person's roster" for a change.
 *
 * The semantics are the manual assign path's: a breach is a hard block. The
 * caller answers 400 with the warnings and writes nothing. There is no
 * manager override. Every write that gets past this gate is recorded in
 * the audit trail (#4) by the service that makes it, with who did it. The
 * auto-scheduler is not routed through here: it solves inside the same
 * limits and writes through ShiftService.bulkAssignShifts directly.
 */

type ShiftId = string | number;

/** Postgres returns bigint ids as strings and JSON bodies carry numbers. */
const idKey = (id: ShiftId): string => String(id);

const startOf = (shift: Shift): number => new Date(shift.time_start).getTime();

/** A shift going onto a person's roster, with the times it will have. */
export interface AssignmentProposal {
  shift: Shift;
  employeeId: string;
}

/** What else the same change does to that person's roster. */
export interface RosterChange {
  /** Shifts the change takes off the roster, like the one a trade gives away. */
  releasing?: ReadonlyArray<ShiftId>;
  /** Shifts the change also adds that were already checked: earlier items of a bulk request. */
  joining?: ReadonlyArray<Shift>;
}

/** The two shifts and two people in a trade. */
export interface TradeSwap {
  postedShift: Shift;
  offeredShift: Shift;
  /** Holds the posted shift now, and takes the offered one. */
  shiftOwnerId: string;
  /** Holds the offered shift now, and takes the posted one. */
  offeringEmployeeId: string;
}

/** The check for each side of a trade. */
export interface TradeCompliance {
  owner: ComplianceResult;
  offerer: ComplianceResult;
}

/** A write refused because it would breach the venue's limits. Answers 400. */
export class NonCompliantChangeError extends AppError {
  readonly warnings: string[];

  constructor(message: string, warnings: string[]) {
    super(message, 400, { warnings });
    this.name = 'NonCompliantChangeError';
    this.warnings = warnings;
  }
}

/**
 * The person's roster as it would stand after the change, without the
 * proposed shift, in start order. The proposed shift is left out because an
 * edit or a re-assignment would otherwise count its old times as well as its
 * new ones. The order matters: checkShiftCompliance takes the shifts either
 * side of the new one by position.
 */
function rosterAfter(
  scheduled: ReadonlyArray<Shift>,
  proposed: Shift,
  change: RosterChange,
): Shift[] {
  const leaving = new Set<string>([
    idKey(proposed.id),
    ...(change.releasing ?? []).map(idKey),
  ]);
  return [...scheduled, ...(change.joining ?? [])]
    .filter((shift) => !leaving.has(idKey(shift.id)))
    .sort((a, b) => startOf(a) - startOf(b));
}

async function scheduledShiftsOf(employeeId: string): Promise<Shift[]> {
  return (await getScheduledShiftsByEmployee(employeeId)) ?? [];
}

export class AssignmentComplianceService {
  /** May this shift, with these times, go on this person's roster? */
  static async check(
    proposal: AssignmentProposal,
    context: ComplianceContext,
    change: RosterChange = {},
  ): Promise<ComplianceResult> {
    const scheduled = await scheduledShiftsOf(proposal.employeeId);
    return ComplianceService.checkShiftCompliance(
      rosterAfter(scheduled, proposal.shift, change),
      proposal.shift,
      context,
    );
  }

  /**
   * A bulk request, item by item in request order. Each item is checked
   * against the person's roster plus the items before it in the request that
   * passed. Two items that are fine alone but breach together therefore fail
   * on the second, and the passing items are a compliant set on their own,
   * so they can be sent again without the failures.
   */
  static async checkBatch(
    proposals: ReadonlyArray<AssignmentProposal>,
    context: ComplianceContext,
  ): Promise<ComplianceResult[]> {
    const scheduledByPerson = new Map<string, Shift[]>();
    const passedByPerson = new Map<string, Shift[]>();
    const results: ComplianceResult[] = [];

    for (const { shift, employeeId } of proposals) {
      let scheduled = scheduledByPerson.get(employeeId);
      if (!scheduled) {
        scheduled = await scheduledShiftsOf(employeeId);
        scheduledByPerson.set(employeeId, scheduled);
      }
      const passed = passedByPerson.get(employeeId) ?? [];

      const result = ComplianceService.checkShiftCompliance(
        rosterAfter(scheduled, shift, { joining: passed }),
        shift,
        context,
      );
      if (result.compliant) passedByPerson.set(employeeId, [...passed, shift]);
      results.push(result);
    }

    return results;
  }

  /**
   * A trade swaps two shifts. The owner takes the offered shift and gives up
   * the posted one; the offerer takes the posted shift and gives up the
   * offered one. Both people are checked, the owner first.
   */
  static async checkTrade(
    swap: TradeSwap,
    context: ComplianceContext,
  ): Promise<TradeCompliance> {
    const owner = await this.check(
      { shift: swap.offeredShift, employeeId: swap.shiftOwnerId },
      context,
      { releasing: [swap.postedShift.id] },
    );
    const offerer = await this.check(
      { shift: swap.postedShift, employeeId: swap.offeringEmployeeId },
      context,
      { releasing: [swap.offeredShift.id] },
    );
    return { owner, offerer };
  }
}
