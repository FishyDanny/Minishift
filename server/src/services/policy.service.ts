import * as repo from '../data-access/policy.repository';
import { pendingPolicyAcks } from '../data-access/hr.repository';
import { badRequest, conflict, forbidden, notFound } from '../utils/errors';
import { Role } from '../../../shared/types/user.types';
import type {
  CreatePolicyRequest,
  EmployeePolicyAck,
  Policy,
  PolicyAckReport,
  PolicyAcknowledgement,
  PolicyBodyFormat,
  PolicyDetail,
  PolicySummary,
  PolicyVersionSummary,
  UpdatePolicyDraftRequest,
} from '../../../shared/types/hr.types';

/**
 * The policy library: lineages, drafts, publishing, withdrawal, reading,
 * version history and acknowledgement tracking (#110, #112, #113, #115,
 * #116). The company always comes from the caller's session; a policy id
 * from another company is simply not found.
 */

export interface Viewer {
  id: string;
  companyId: string;
  role: Role;
}

const isManager = (v: Viewer) =>
  v.role === Role.Manager || v.role === Role.Admin;

const TITLE_MAX = 200;
const BODY_MAX = 100_000;

const cleanTitle = (value: unknown): string => {
  if (typeof value !== 'string' || value.trim() === '') {
    throw badRequest('A policy needs a title.');
  }
  const title = value.trim();
  if (title.length > TITLE_MAX) {
    throw badRequest(`Keep the title under ${TITLE_MAX} characters.`);
  }
  return title;
};

const cleanBody = (value: unknown): string => {
  if (typeof value !== 'string' || value.trim() === '') {
    throw badRequest('A policy needs some text.');
  }
  if (value.length > BODY_MAX) {
    throw badRequest('That policy is too long to save in one piece.');
  }
  return value.replace(/\r\n?/g, '\n').trimEnd();
};

const cleanFormat = (value: unknown): PolicyBodyFormat | undefined => {
  if (value === undefined) return undefined;
  if (value === 'plain' || value === 'markdown') return value;
  throw badRequest('body_format must be "markdown" or "plain".');
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Look up a version this viewer may see, or 404. Staff never see drafts. */
async function visibleVersion(
  viewer: Viewer,
  id: string,
): Promise<repo.PolicyWithState> {
  if (!UUID.test(id)) throw notFound('No such policy');
  const policy = await repo.getPolicy(viewer.companyId, id);
  if (!policy) throw notFound('No such policy');
  if (policy.state === 'draft' && !isManager(viewer)) {
    throw notFound('No such policy');
  }
  return policy;
}

export class PolicyLibraryService {
  /** The library (#112): one row per policy, no bodies. */
  static async list(viewer: Viewer): Promise<PolicySummary[]> {
    const rows = await repo.listLibrary(viewer.companyId, viewer.id);
    const manager = isManager(viewer);
    const out: PolicySummary[] = [];
    for (const r of rows) {
      if (!manager && !r.current_id) continue; // staff: in force only
      const inForce = r.current_id !== null;
      out.push({
        id: (inForce ? r.current_id : r.latest_id) as string,
        policy_group_id: r.policy_group_id,
        title: (inForce ? r.current_title : r.latest_title) as string,
        version: (inForce ? r.current_version : r.latest_version) as number,
        state: inForce ? 'current' : r.latest_state,
        published_at: inForce ? r.current_published_at : r.latest_published_at,
        draft_id: manager ? r.draft_id : null,
        draft_version: manager ? r.draft_version : null,
        viewer_acknowledged: inForce ? r.viewer_acknowledged : false,
        acknowledged_count: manager && inForce ? r.acknowledged_count : null,
        staff_count: manager && inForce ? r.staff_count : null,
      });
    }
    return out;
  }

  /** One version with its body (#112). */
  static async get(viewer: Viewer, id: string): Promise<PolicyDetail> {
    const policy = await visibleVersion(viewer, id);
    const [heads, ackedAt] = await Promise.all([
      repo.getLineageHeads(viewer.companyId, policy.policy_group_id),
      repo.viewerAcknowledgedAt(policy.id, policy.version, viewer.id),
    ]);
    return {
      ...policy,
      viewer_acknowledged_at: ackedAt,
      current_id: heads.current?.id ?? null,
      current_version: heads.current?.version ?? null,
      draft_id: isManager(viewer) ? (heads.draft?.id ?? null) : null,
    };
  }

  /** Every version of the policy this id belongs to (#113). */
  static async versions(
    viewer: Viewer,
    id: string,
  ): Promise<PolicyVersionSummary[]> {
    const policy = await visibleVersion(viewer, id);
    const all = await repo.listVersions(
      viewer.companyId,
      policy.policy_group_id,
    );
    return isManager(viewer) ? all : all.filter((v) => v.state !== 'draft');
  }

  /**
   * A new draft (#115). With a lineage id it is the next version of that
   * policy, and a lineage may hold one draft at a time, so a second draft
   * cannot burn a version number. Without one, it continues the policy whose
   * newest version has this exact title (what older clients mean), or
   * starts a new policy.
   */
  static async createDraft(
    viewer: Viewer,
    input: CreatePolicyRequest,
  ): Promise<Policy> {
    const title = cleanTitle(input.title);
    const body = cleanBody(input.body);
    const bodyFormat = cleanFormat(input.body_format) ?? 'markdown';

    let groupId: string | null = null;
    if (input.policy_group_id !== undefined) {
      if (
        typeof input.policy_group_id !== 'string' ||
        !UUID.test(input.policy_group_id)
      ) {
        throw badRequest('policy_group_id is not valid.');
      }
      const heads = await repo.getLineageHeads(
        viewer.companyId,
        input.policy_group_id,
      );
      if (!heads.latest) throw notFound('No such policy');
      groupId = input.policy_group_id;
    } else {
      groupId = await repo.findLineageByTitle(viewer.companyId, title);
    }

    if (groupId) {
      const { draft } = await repo.getLineageHeads(viewer.companyId, groupId);
      if (draft) {
        throw conflict(
          `This policy already has a draft (version ${draft.version}). Edit that draft instead.`,
          { draft_id: draft.id },
        );
      }
    }
    return repo.insertDraft({
      companyId: viewer.companyId,
      groupId,
      title,
      body,
      bodyFormat,
    });
  }

  /**
   * Edit a draft (#115). Renaming changes this version's title only: earlier
   * versions keep the name they were published and acknowledged under.
   */
  static async updateDraft(
    viewer: Viewer,
    id: string,
    patch: UpdatePolicyDraftRequest,
  ): Promise<Policy> {
    const existing = await visibleVersion(viewer, id);
    if (existing.state !== 'draft') {
      throw conflict(
        'A published version cannot be changed, because people may have acknowledged it. Start a new version instead.',
      );
    }
    const updated = await repo.updateDraft(viewer.companyId, id, {
      title: patch.title !== undefined ? cleanTitle(patch.title) : undefined,
      body: patch.body !== undefined ? cleanBody(patch.body) : undefined,
      bodyFormat: cleanFormat(patch.body_format),
    });
    if (!updated) {
      throw conflict('This draft has just been published. Reload to see it.');
    }
    return updated;
  }

  /** Delete a draft (#115). Published versions are withdrawn instead. */
  static async deleteDraft(viewer: Viewer, id: string): Promise<void> {
    const existing = await visibleVersion(viewer, id);
    if (existing.state !== 'draft') {
      throw conflict(
        'Only an unpublished draft can be deleted. Withdraw a published policy instead, which keeps its history.',
      );
    }
    if (!(await repo.deleteDraft(viewer.companyId, id))) {
      throw conflict('This draft has just been published. Reload to see it.');
    }
  }

  static async publish(viewer: Viewer, id: string): Promise<Policy> {
    const existing = await visibleVersion(viewer, id);
    if (existing.state !== 'draft') {
      throw conflict(`Version ${existing.version} is already published.`);
    }
    const published = await repo.publishDraft(viewer.companyId, id);
    if (!published)
      throw conflict(`Version ${existing.version} is already published.`);
    return published;
  }

  /**
   * Withdraw the version in force (#115): it leaves every pending list, and
   * its history and acknowledgements stay exactly as they were.
   */
  static async withdraw(viewer: Viewer, id: string): Promise<Policy> {
    const existing = await visibleVersion(viewer, id);
    if (existing.state !== 'current') {
      throw conflict('Only the version in force can be withdrawn.');
    }
    const withdrawn = await repo.withdrawVersion(viewer.companyId, id);
    if (!withdrawn)
      throw conflict('Only the version in force can be withdrawn.');
    return withdrawn;
  }

  /**
   * Acknowledge the version in force. A replaced or withdrawn version cannot
   * be acknowledged (#114): staff are shown the current text instead.
   */
  static async acknowledge(
    viewer: Viewer,
    id: string,
    version: unknown,
  ): Promise<PolicyAcknowledgement | null> {
    if (typeof version !== 'number' || !Number.isInteger(version)) {
      throw badRequest('policy_version is required');
    }
    const policy = await visibleVersion(viewer, id);
    if (policy.state !== 'current' || policy.version !== version) {
      throw conflict(
        'This version is no longer the one in force. Open the policy again to read the current version.',
      );
    }
    return repo.insertAcknowledgement(
      policy.id,
      viewer.id,
      viewer.companyId,
      version,
    );
  }

  static pending(viewer: Viewer): Promise<Policy[]> {
    return pendingPolicyAcks(viewer.companyId, viewer.id);
  }

  /** Who has and has not acknowledged the version in force (#116). */
  static async acknowledgements(
    viewer: Viewer,
    id: string,
  ): Promise<PolicyAckReport> {
    if (!isManager(viewer)) throw forbidden();
    const policy = await visibleVersion(viewer, id);
    const { current } = await repo.getLineageHeads(
      viewer.companyId,
      policy.policy_group_id,
    );
    if (!current || !current.published_at) {
      throw conflict('This policy has no published version in force.');
    }
    const rows = await repo.ackStatusFor(viewer.companyId, current);
    const acknowledged = rows.filter((r) => r.acknowledged_at).length;
    return {
      policy_id: current.id,
      title: current.title,
      version: current.version,
      published_at: current.published_at,
      acknowledged,
      outstanding: rows.length - acknowledged,
      rows,
    };
  }

  /** An employee's acknowledgements (#116): themselves, or a manager. */
  static async acknowledgementsOf(
    viewer: Viewer,
    profileId: string,
  ): Promise<EmployeePolicyAck[]> {
    if (!UUID.test(profileId)) throw notFound('No such person');
    if (viewer.id !== profileId && !isManager(viewer)) throw forbidden();
    if (!(await repo.profileInCompany(viewer.companyId, profileId))) {
      throw notFound('No such person');
    }
    return repo.acknowledgementsOf(viewer.companyId, profileId);
  }
}

/** A cell that a spreadsheet will not run as a formula. */
function csvCell(value: string | number | null): string {
  if (value === null) return '';
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * The acknowledgement report as CSV (#116): the file a venue hands an auditor
 * or insurer. Times are written in the venue's timezone with the offset.
 */
export function ackReportCsv(
  report: PolicyAckReport,
  timeZone: string,
): string {
  const when = (iso: string | null): string => {
    if (!iso) return '';
    const d = new Date(iso);
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'shortOffset',
    }).formatToParts(d);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
    return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')} ${get('timeZoneName')}`;
  };
  const header = [
    'Policy',
    'Version',
    'Name',
    'Email',
    'Role',
    'Status',
    'Acknowledged at',
    'Last version acknowledged',
    'Days outstanding',
  ];
  const lines = report.rows.map((r) =>
    [
      report.title,
      report.version,
      `${r.first_name} ${r.last_name}`.trim(),
      r.email,
      r.role.replace('_', ' '),
      r.acknowledged_at ? 'Acknowledged' : 'Outstanding',
      when(r.acknowledged_at),
      r.last_acknowledged_version,
      r.days_outstanding,
    ]
      .map(csvCell)
      .join(','),
  );
  return [header.map(csvCell).join(','), ...lines].join('\r\n') + '\r\n';
}
