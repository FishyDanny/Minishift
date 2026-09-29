const mockQuery = jest.fn();
jest.mock('../../../src/utils/database', () => ({
  pool: { query: (...a: unknown[]) => mockQuery(...a) },
}));

import {
  pendingPolicyAcks,
  pendingAckCount,
  CURRENT_POLICY_SQL,
} from '../../../src/data-access/hr.repository';

/**
 * #114: publishing v2 before someone acknowledged v1 left v1 in their pending
 * list and in the manager's count for ever. The fix is a predicate in SQL, so
 * this checks both queries carry it; the behaviour itself was checked against
 * Postgres on the local stack (publish twice, one pending row, count 1).
 */
describe('pending policy acknowledgements (#114)', () => {
  beforeEach(() => mockQuery.mockReset());

  it('defines "current" as published and not superseded', () => {
    expect(CURRENT_POLICY_SQL).toMatch(/published_at IS NOT NULL/);
    expect(CURRENT_POLICY_SQL).toMatch(/superseded_by IS NULL/);
  });

  it('asks only for versions still in force', async () => {
    mockQuery.mockResolvedValue({ rows: [] });
    await pendingPolicyAcks('co-1', 'prof-1');
    const sql = String(mockQuery.mock.calls[0][0]);
    expect(sql).toContain(CURRENT_POLICY_SQL);
    expect(mockQuery.mock.calls[0][1]).toEqual(['co-1', 'prof-1']);
  });

  it('counts only versions still in force', async () => {
    mockQuery.mockResolvedValue({ rows: [{ count: 1 }] });
    expect(await pendingAckCount('co-1', 'prof-1')).toBe(1);
    expect(String(mockQuery.mock.calls[0][0])).toContain(CURRENT_POLICY_SQL);
  });
});
