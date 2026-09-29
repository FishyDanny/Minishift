const repo = {
  getPolicy: jest.fn(),
  getLineageHeads: jest.fn(),
  findLineageByTitle: jest.fn(),
  insertDraft: jest.fn(),
  updateDraft: jest.fn(),
  deleteDraft: jest.fn(),
  publishDraft: jest.fn(),
  withdrawVersion: jest.fn(),
  listLibrary: jest.fn(),
  viewerAcknowledgedAt: jest.fn(),
  listVersions: jest.fn(),
  ackStatusFor: jest.fn(),
  acknowledgementsOf: jest.fn(),
  profileInCompany: jest.fn(),
  insertAcknowledgement: jest.fn(),
};
jest.mock('../../../src/data-access/policy.repository', () => ({
  ...repo,
  IN_FORCE_SQL: () => 'in force',
}));
jest.mock('../../../src/data-access/hr.repository', () => ({
  pendingPolicyAcks: jest.fn(async () => []),
}));

import {
  PolicyLibraryService,
  ackReportCsv,
  type Viewer,
} from '../../../src/services/policy.service';
import { Role } from '../../../../shared/types/user.types';
import type {
  Policy,
  PolicyAckReport,
  PolicyState,
} from '../../../../shared/types/hr.types';

const GROUP = '11111111-1111-4111-8111-111111111111';
const ID = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

const owner: Viewer = { id: 'owner', companyId: 'co-1', role: Role.Admin };
const manager: Viewer = { id: 'mgr', companyId: 'co-1', role: Role.Manager };
const staff: Viewer = { id: 'kim', companyId: 'co-1', role: Role.Employee };

const version = (
  n: number,
  state: PolicyState,
  extra: Partial<Policy> = {},
): Policy & { state: PolicyState } => ({
  id: ID(n),
  company_id: 'co-1',
  policy_group_id: GROUP,
  title: 'Code of Conduct',
  body: `Version ${n}`,
  body_format: 'markdown',
  version: n,
  published_at: state === 'draft' ? null : '2026-09-01T00:00:00.000Z',
  superseded_by: state === 'superseded' ? ID(n + 1) : null,
  archived_at: state === 'withdrawn' ? '2026-09-20T00:00:00.000Z' : null,
  created_at: '2026-08-30T00:00:00.000Z',
  state,
  ...extra,
});

beforeEach(() => jest.resetAllMocks());

describe('library (#112)', () => {
  const rows = [
    {
      policy_group_id: GROUP,
      latest_id: ID(3),
      latest_version: 3,
      latest_title: 'Workplace Conduct',
      latest_state: 'draft',
      latest_published_at: null,
      current_id: ID(2),
      current_version: 2,
      current_title: 'Code of Conduct',
      current_published_at: '2026-09-01T00:00:00.000Z',
      draft_id: ID(3),
      draft_version: 3,
      viewer_acknowledged: true,
      acknowledged_count: 18,
      staff_count: 24,
    },
    {
      policy_group_id: 'g2',
      latest_id: ID(5),
      latest_version: 1,
      latest_title: 'Leave (not yet published)',
      latest_state: 'draft',
      latest_published_at: null,
      current_id: null,
      current_version: null,
      current_title: null,
      current_published_at: null,
      draft_id: ID(5),
      draft_version: 1,
      viewer_acknowledged: false,
      acknowledged_count: 0,
      staff_count: 24,
    },
  ];

  it('gives managers every policy with drafts and the 18/24 roll-up', async () => {
    repo.listLibrary.mockResolvedValue(rows);
    const list = await PolicyLibraryService.list(manager);
    expect(list).toHaveLength(2);
    expect(list[0]).toMatchObject({
      id: ID(2),
      title: 'Code of Conduct',
      state: 'current',
      draft_id: ID(3),
      acknowledged_count: 18,
      staff_count: 24,
    });
    expect(list[1]).toMatchObject({ state: 'draft', staff_count: null });
  });

  it('gives staff only what is in force, with no counts or drafts', async () => {
    repo.listLibrary.mockResolvedValue(rows);
    const list = await PolicyLibraryService.list(staff);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({
      id: ID(2),
      viewer_acknowledged: true,
      draft_id: null,
      acknowledged_count: null,
      staff_count: null,
    });
    // And never the body.
    expect(list[0]).not.toHaveProperty('body');
  });
});

describe('reading a version (#112, #113)', () => {
  it('404s a draft for staff, and anything outside the company', async () => {
    repo.getPolicy.mockResolvedValue(version(3, 'draft'));
    await expect(PolicyLibraryService.get(staff, ID(3))).rejects.toMatchObject({
      statusCode: 404,
    });
    repo.getPolicy.mockResolvedValue(null);
    await expect(PolicyLibraryService.get(owner, ID(3))).rejects.toMatchObject({
      statusCode: 404,
    });
    await expect(
      PolicyLibraryService.get(owner, 'not-a-uuid'),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('lets staff read a superseded version they may have agreed to', async () => {
    repo.getPolicy.mockResolvedValue(version(1, 'superseded'));
    repo.getLineageHeads.mockResolvedValue({
      current: version(2, 'current'),
      draft: version(3, 'draft'),
      latest: version(3, 'draft'),
    });
    repo.viewerAcknowledgedAt.mockResolvedValue('2026-09-02T00:00:00.000Z');
    const detail = await PolicyLibraryService.get(staff, ID(1));
    expect(detail).toMatchObject({
      state: 'superseded',
      current_id: ID(2),
      current_version: 2,
      viewer_acknowledged_at: '2026-09-02T00:00:00.000Z',
      draft_id: null,
    });
    expect(repo.viewerAcknowledgedAt).toHaveBeenCalledWith(ID(1), 1, 'kim');
  });

  it('hides drafts from the version list for staff', async () => {
    repo.getPolicy.mockResolvedValue(version(2, 'current'));
    repo.listVersions.mockResolvedValue([
      { id: ID(3), version: 3, state: 'draft' },
      { id: ID(2), version: 2, state: 'current' },
      { id: ID(1), version: 1, state: 'superseded' },
    ]);
    expect(await PolicyLibraryService.versions(staff, ID(2))).toHaveLength(2);
    expect(await PolicyLibraryService.versions(manager, ID(2))).toHaveLength(3);
    expect(repo.listVersions).toHaveBeenCalledWith('co-1', GROUP);
  });
});

describe('drafts, publishing and withdrawal (#115)', () => {
  it('adds the next version to a named lineage', async () => {
    repo.getLineageHeads.mockResolvedValue({
      current: version(2, 'current'),
      draft: null,
      latest: version(2, 'current'),
    });
    repo.insertDraft.mockResolvedValue(version(3, 'draft'));
    await PolicyLibraryService.createDraft(owner, {
      title: ' Workplace Conduct ',
      body: '# Conduct\r\nBe kind.',
      policy_group_id: GROUP,
    });
    expect(repo.insertDraft).toHaveBeenCalledWith({
      companyId: 'co-1',
      groupId: GROUP,
      title: 'Workplace Conduct',
      body: '# Conduct\nBe kind.',
      bodyFormat: 'markdown',
    });
  });

  it('refuses a second draft, so no version number is burned', async () => {
    repo.getLineageHeads.mockResolvedValue({
      current: version(2, 'current'),
      draft: version(3, 'draft'),
      latest: version(3, 'draft'),
    });
    await expect(
      PolicyLibraryService.createDraft(owner, {
        title: 'Code of Conduct',
        body: 'x',
        policy_group_id: GROUP,
      }),
    ).rejects.toMatchObject({ statusCode: 409, details: { draft_id: ID(3) } });
    expect(repo.insertDraft).not.toHaveBeenCalled();
  });

  it('continues the policy with this exact title for clients that send no lineage', async () => {
    repo.findLineageByTitle.mockResolvedValue(GROUP);
    repo.getLineageHeads.mockResolvedValue({
      current: version(1, 'current'),
      draft: null,
      latest: version(1, 'current'),
    });
    await PolicyLibraryService.createDraft(owner, {
      title: 'Code of Conduct',
      body: 'v2',
    });
    expect(repo.insertDraft).toHaveBeenCalledWith(
      expect.objectContaining({ groupId: GROUP }),
    );
  });

  it('starts a new policy for a new title', async () => {
    repo.findLineageByTitle.mockResolvedValue(null);
    await PolicyLibraryService.createDraft(owner, {
      title: 'Leave',
      body: 'Ask early.',
      body_format: 'plain',
    });
    expect(repo.insertDraft).toHaveBeenCalledWith(
      expect.objectContaining({ groupId: null, bodyFormat: 'plain' }),
    );
  });

  it('validates the title, body and format', async () => {
    await expect(
      PolicyLibraryService.createDraft(owner, { title: ' ', body: 'x' }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      PolicyLibraryService.createDraft(owner, { title: 'x', body: '' }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      PolicyLibraryService.createDraft(owner, {
        title: 'x',
        body: 'y',
        body_format: 'html' as 'plain',
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('edits and renames a draft, but never a published version', async () => {
    repo.getPolicy.mockResolvedValue(version(3, 'draft'));
    repo.updateDraft.mockResolvedValue(
      version(3, 'draft', { title: 'Workplace Conduct' }),
    );
    await PolicyLibraryService.updateDraft(owner, ID(3), {
      title: 'Workplace Conduct',
    });
    expect(repo.updateDraft).toHaveBeenCalledWith('co-1', ID(3), {
      title: 'Workplace Conduct',
      body: undefined,
      bodyFormat: undefined,
    });

    repo.getPolicy.mockResolvedValue(version(2, 'current'));
    await expect(
      PolicyLibraryService.updateDraft(owner, ID(2), { body: 'changed' }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('deletes drafts only; published versions are withdrawn instead', async () => {
    repo.getPolicy.mockResolvedValue(version(3, 'draft'));
    repo.deleteDraft.mockResolvedValue(true);
    await PolicyLibraryService.deleteDraft(owner, ID(3));
    repo.getPolicy.mockResolvedValue(version(1, 'superseded'));
    await expect(
      PolicyLibraryService.deleteDraft(owner, ID(1)),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('publishes drafts only', async () => {
    repo.getPolicy.mockResolvedValue(version(2, 'current'));
    await expect(
      PolicyLibraryService.publish(owner, ID(2)),
    ).rejects.toMatchObject({ statusCode: 409 });
    repo.getPolicy.mockResolvedValue(version(3, 'draft'));
    repo.publishDraft.mockResolvedValue(version(3, 'current'));
    await PolicyLibraryService.publish(owner, ID(3));
    expect(repo.publishDraft).toHaveBeenCalledWith('co-1', ID(3));
  });

  it('withdraws only the version in force', async () => {
    repo.getPolicy.mockResolvedValue(version(1, 'superseded'));
    await expect(
      PolicyLibraryService.withdraw(owner, ID(1)),
    ).rejects.toMatchObject({ statusCode: 409 });
    repo.getPolicy.mockResolvedValue(version(2, 'current'));
    repo.withdrawVersion.mockResolvedValue(version(2, 'withdrawn'));
    await PolicyLibraryService.withdraw(owner, ID(2));
    expect(repo.withdrawVersion).toHaveBeenCalledWith('co-1', ID(2));
  });
});

describe('acknowledging (#114)', () => {
  it('records an acknowledgement of the version in force', async () => {
    repo.getPolicy.mockResolvedValue(version(2, 'current'));
    repo.insertAcknowledgement.mockResolvedValue({ id: 'ack' });
    await PolicyLibraryService.acknowledge(staff, ID(2), 2);
    expect(repo.insertAcknowledgement).toHaveBeenCalledWith(
      ID(2),
      'kim',
      'co-1',
      2,
    );
  });

  it('refuses a replaced or withdrawn version, or a mismatched number', async () => {
    for (const [v, state] of [
      [1, 'superseded'],
      [2, 'withdrawn'],
    ] as const) {
      repo.getPolicy.mockResolvedValue(version(v, state));
      await expect(
        PolicyLibraryService.acknowledge(staff, ID(v), v),
      ).rejects.toMatchObject({ statusCode: 409 });
    }
    repo.getPolicy.mockResolvedValue(version(2, 'current'));
    await expect(
      PolicyLibraryService.acknowledge(staff, ID(2), 1),
    ).rejects.toMatchObject({ statusCode: 409 });
    await expect(
      PolicyLibraryService.acknowledge(staff, ID(2), 'two'),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(repo.insertAcknowledgement).not.toHaveBeenCalled();
  });
});

describe('tracking (#116)', () => {
  const rows = [
    {
      profile_id: 'p1',
      first_name: 'Sam',
      last_name: 'Wu',
      email: 'sam@laneway.test',
      role: 'employee',
      acknowledged_at: null,
      last_acknowledged_version: 1,
      days_outstanding: 12,
    },
    {
      profile_id: 'p2',
      first_name: 'Mia',
      last_name: 'Rossi',
      email: 'mia@laneway.test',
      role: 'team_leader',
      acknowledged_at: '2026-09-03T01:30:00.000Z',
      last_acknowledged_version: 2,
      days_outstanding: null,
    },
  ];

  it('reports against the version in force, from any version of the policy', async () => {
    repo.getPolicy.mockResolvedValue(version(1, 'superseded'));
    repo.getLineageHeads.mockResolvedValue({
      current: version(2, 'current'),
      draft: null,
      latest: version(2, 'current'),
    });
    repo.ackStatusFor.mockResolvedValue(rows);
    const report = await PolicyLibraryService.acknowledgements(manager, ID(1));
    expect(repo.ackStatusFor).toHaveBeenCalledWith(
      'co-1',
      expect.objectContaining({ id: ID(2) }),
    );
    expect(report).toMatchObject({
      policy_id: ID(2),
      version: 2,
      acknowledged: 1,
      outstanding: 1,
    });
  });

  it('is for managers, and needs a version in force', async () => {
    await expect(
      PolicyLibraryService.acknowledgements(staff, ID(2)),
    ).rejects.toMatchObject({ statusCode: 403 });
    repo.getPolicy.mockResolvedValue(version(2, 'withdrawn'));
    repo.getLineageHeads.mockResolvedValue({
      current: null,
      draft: null,
      latest: version(2, 'withdrawn'),
    });
    await expect(
      PolicyLibraryService.acknowledgements(manager, ID(2)),
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('shows a person their own acknowledgements; others need a manager', async () => {
    repo.profileInCompany.mockResolvedValue(true);
    repo.acknowledgementsOf.mockResolvedValue([]);
    const kim = '22222222-2222-4222-8222-222222222222';
    await PolicyLibraryService.acknowledgementsOf({ ...staff, id: kim }, kim);
    await expect(
      PolicyLibraryService.acknowledgementsOf(staff, kim),
    ).rejects.toMatchObject({ statusCode: 403 });
    repo.profileInCompany.mockResolvedValue(false);
    await expect(
      PolicyLibraryService.acknowledgementsOf(manager, kim),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('exports CSV with venue-local times and no spreadsheet formulas', () => {
    const report: PolicyAckReport = {
      policy_id: ID(2),
      title: '=HYPERLINK("x") Conduct, v2',
      version: 2,
      published_at: '2026-09-01T00:00:00.000Z',
      acknowledged: 1,
      outstanding: 1,
      rows,
    };
    const csv = ackReportCsv(report, 'Australia/Sydney');
    const lines = csv.trim().split('\r\n');
    expect(lines[0]).toBe(
      'Policy,Version,Name,Email,Role,Status,Acknowledged at,Last version acknowledged,Days outstanding',
    );
    expect(lines[1]).toBe(
      `"'=HYPERLINK(""x"") Conduct, v2",2,Sam Wu,sam@laneway.test,employee,Outstanding,,1,12`,
    );
    expect(lines[2]).toContain(
      'team leader,Acknowledged,2026-09-03 11:30 GMT+10,2,',
    );
  });
});
