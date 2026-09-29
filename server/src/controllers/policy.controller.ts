import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import {
  PolicyLibraryService,
  ackReportCsv,
  type Viewer,
} from '../services/policy.service';
import { getCompanySettings } from '../data-access/settings.repository';
import { unauthorised } from '../utils/errors';
import type { Role } from '../../../shared/types/user.types';

const UTF8_BOM = String.fromCharCode(0xfeff);

const ok = (res: Response, data: unknown, status = 200) =>
  res.status(status).json({ success: true, data });

/** The person asking, always from the session. */
const viewerOf = (req: AuthRequest): Viewer => {
  const u = req.user;
  if (!u?.id || !u.company_id) throw unauthorised();
  return { id: u.id, companyId: u.company_id, role: u.role as Role };
};

export async function listPolicies(req: AuthRequest, res: Response) {
  return ok(res, await PolicyLibraryService.list(viewerOf(req)));
}

export async function pendingPolicies(req: AuthRequest, res: Response) {
  return ok(res, await PolicyLibraryService.pending(viewerOf(req)));
}

export async function getPolicy(req: AuthRequest, res: Response) {
  return ok(res, await PolicyLibraryService.get(viewerOf(req), req.params.id));
}

export async function listPolicyVersions(req: AuthRequest, res: Response) {
  return ok(
    res,
    await PolicyLibraryService.versions(viewerOf(req), req.params.id),
  );
}

export async function createPolicy(req: AuthRequest, res: Response) {
  return ok(
    res,
    await PolicyLibraryService.createDraft(viewerOf(req), req.body ?? {}),
    201,
  );
}

export async function updatePolicyDraft(req: AuthRequest, res: Response) {
  return ok(
    res,
    await PolicyLibraryService.updateDraft(
      viewerOf(req),
      req.params.id,
      req.body ?? {},
    ),
  );
}

export async function deletePolicyDraft(req: AuthRequest, res: Response) {
  await PolicyLibraryService.deleteDraft(viewerOf(req), req.params.id);
  return res.status(204).end();
}

export async function publishPolicy(req: AuthRequest, res: Response) {
  return ok(
    res,
    await PolicyLibraryService.publish(viewerOf(req), req.params.id),
  );
}

export async function withdrawPolicy(req: AuthRequest, res: Response) {
  return ok(
    res,
    await PolicyLibraryService.withdraw(viewerOf(req), req.params.id),
  );
}

export async function acknowledgePolicy(req: AuthRequest, res: Response) {
  const ack = await PolicyLibraryService.acknowledge(
    viewerOf(req),
    req.params.id,
    req.body?.policy_version,
  );
  return ok(res, ack, ack ? 201 : 200);
}

/** JSON, or the CSV an auditor gets with ?format=csv (#116). */
export async function policyAcknowledgements(req: AuthRequest, res: Response) {
  const viewer = viewerOf(req);
  const report = await PolicyLibraryService.acknowledgements(
    viewer,
    req.params.id,
  );
  if (req.query.format !== 'csv') return ok(res, report);

  const { timezone } = await getCompanySettings(viewer.companyId);
  const slug =
    report.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'policy';
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${slug}-v${report.version}-acknowledgements.csv"`,
  );
  res.setHeader('Cache-Control', 'no-store');
  // A byte-order mark so Excel reads the names as UTF-8.
  return res.send(UTF8_BOM + ackReportCsv(report, timezone));
}

export async function employeeAcknowledgements(
  req: AuthRequest,
  res: Response,
) {
  return ok(
    res,
    await PolicyLibraryService.acknowledgementsOf(
      viewerOf(req),
      req.params.profileId,
    ),
  );
}
