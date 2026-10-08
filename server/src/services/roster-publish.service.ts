import {
  getShiftsInRange,
  markRostersPublished,
} from '../data-access/roster.repository';
import { getCompanySettings } from '../data-access/settings.repository';
import {
  attachLooseShifts,
  getCompanyRostersBetween,
} from '../data-access/roster-week.repository';
import { venueDateOf, venueWeek } from '../utils/venue-time';
import { PublishReceiptService } from './publish-receipt.service';
import { ComplianceService } from './compliance.service';
import { RosterNoticeService } from './roster-notice.service';
import { EmailService } from './email.service';
import type {
  RosterPublishPreview,
  RosterPublishResult,
} from '../../../shared/types/roster.types';
import { badRequest } from '../utils/errors';
import { AuditService } from './audit.service';
import { userActor } from '../utils/audit-actor';

const parseWeekStart = (value: unknown): Date => {
  if (typeof value !== 'string' || value.trim() === '') {
    throw badRequest('weekStart is required');
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw badRequest(`weekStart is not a valid date: ${value}`);
  }
  return parsed;
};

export class RosterPublishService {
  /**
   * What publishing this week would commit, computed from the shifts actually
   * in range.
   *
   * This replaces a confirmation dialog that displayed a fixed warning about
   * a fictional employee, hours as shift-count times five, and a labour cost
   * as shift-count times 197. Every number below is read from the roster, and
   * cost is absent on purpose: the schema holds no pay rates, so there is no
   * honest figure to show.
   */
  static async preview(
    companyId: string,
    weekStartInput: unknown,
  ): Promise<RosterPublishPreview> {
    const settings = await getCompanySettings(companyId);
    // The venue's calendar week, not 7 x 24 hours: the week daylight saving
    // starts is 167 hours long and the week it ends is 169 (#129).
    const { start: weekStart, end: weekEnd } = venueWeek(
      parseWeekStart(weekStartInput),
      settings.timezone,
    );
    const [shifts, rosters] = await Promise.all([
      getShiftsInRange(
        companyId,
        weekStart.toISOString(),
        weekEnd.toISOString(),
      ),
      // Roster rows are dated on the venue's calendar. Casting the instants
      // to dates in the database's UTC session picked up the Sunday before
      // and the Monday after a Sydney week as well.
      getCompanyRostersBetween(
        companyId,
        venueDateOf(weekStart, settings.timezone),
        venueDateOf(weekEnd, settings.timezone),
      ),
    ]);

    const audit = ComplianceService.auditShifts(shifts, {
      maxDailyHours: settings.maxDailyHours,
      maxMonthlyHours: settings.maxMonthlyHours,
      minRestHours: settings.minRestHours,
      timezone: settings.timezone,
    });

    return {
      weekStart: weekStart.toISOString(),
      weekEnd: weekEnd.toISOString(),
      rosterIds: rosters.map((r) => r.id),
      totalShifts: audit.totalShifts,
      assignedShifts: audit.assignedShifts,
      unassignedShifts: audit.unassignedShifts,
      totalHours: audit.totalHours,
      staffCount: audit.staffCount,
      violations: audit.violations,
      alreadyPublished:
        rosters.length > 0 && rosters.every((r) => r.published_at !== null),
      emailEnabled: EmailService.enabled(),
    };
  }

  /**
   * Commit the week.
   *
   * Publishing is deliberately still permitted with violations outstanding —
   * the operator is the one accountable for the roster, and blocking them
   * would only push the week back into a spreadsheet. The preview states what
   * they are committing to; this records that they did.
   */
  static async publish(
    companyId: string,
    userId: string,
    weekStartInput: unknown,
  ): Promise<RosterPublishResult> {
    // A shift created outside the roster page (the API, or before rosters
    // existed) has no roster row, and publishing marks roster rows. Give
    // each such shift the roster for its venue-local date first, so a
    // published week means every shift in it.
    const settings = await getCompanySettings(companyId);
    const { timezone } = settings;
    const { start: weekStart, end: weekEnd } = venueWeek(
      parseWeekStart(weekStartInput),
      timezone,
    );
    await attachLooseShifts(
      companyId,
      weekStart.toISOString(),
      new Date(weekEnd.getTime() + 1).toISOString(),
      userId,
      (instant) => venueDateOf(instant, timezone),
    );

    const preview = await RosterPublishService.preview(
      companyId,
      weekStartInput,
    );

    if (preview.rosterIds.length === 0) {
      throw badRequest('There is nothing to publish in this week.');
    }

    const published = await markRostersPublished(
      companyId,
      preview.rosterIds,
      userId,
    );

    // The receipt: what went out, as it stood at this moment.
    const shifts = await getShiftsInRange(
      companyId,
      weekStart.toISOString(),
      weekEnd.toISOString(),
    );
    const receiptId = await PublishReceiptService.record({
      companyId,
      publishedBy: userId,
      weekStart,
      weekEnd,
      timezone,
      limits: settings,
      preview,
      shifts,
    });

    await AuditService.record({
      companyId,
      type: 'roster.published',
      actor: userActor(userId),
      detail: {
        receiptId,
        weekStart: venueDateOf(weekStart, timezone),
        weekEnd: venueDateOf(weekEnd, timezone),
        shiftsPublished: preview.totalShifts,
        violations: preview.violations.length,
      },
    });

    // Tell each rostered person their shifts (#122). After the commit and
    // the receipt on purpose: a mail failure cannot un-publish the week.
    const notices = await RosterNoticeService.notifyPublished({
      companyId,
      shifts,
      timeZone: timezone,
      weekStart,
    });

    return {
      publishedAt: new Date().toISOString(),
      rosterIds: published,
      shiftsPublished: preview.totalShifts,
      receiptId,
      notices,
    };
  }
}
