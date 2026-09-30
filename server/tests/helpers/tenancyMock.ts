import { mockData } from './mockDatabase';
import type {
  TenantId,
  TenantTable,
} from '../../src/data-access/tenancy.repository';

/**
 * An in-memory stand-in for data-access/tenancy.repository, answering from
 * mockData the way the real one answers from Postgres: an id is in a company
 * when its row exists and carries that company_id.
 *
 * Use it from a test file with
 *   jest.mock('../../src/data-access/tenancy.repository', () =>
 *     jest.requireActual('../helpers/tenancyMock').tenancyMock(),
 *   );
 */

interface CompanyScopedRow {
  company_id?: string | null;
}

const owned = (
  table: TenantTable,
  id: TenantId,
  companyId: string,
): boolean => {
  const rows = mockData[table] as Map<string, CompanyScopedRow>;
  return rows.get(String(id))?.company_id === companyId;
};

export function tenancyMock() {
  return {
    inCompany: jest.fn(
      async (
        table: TenantTable,
        id: TenantId | null | undefined,
        companyId: string,
      ): Promise<boolean> =>
        id !== null &&
        id !== undefined &&
        id !== '' &&
        owned(table, id, companyId),
    ),
    allInCompany: jest.fn(
      async (
        table: TenantTable,
        ids: ReadonlyArray<TenantId>,
        companyId: string,
      ): Promise<boolean> => ids.every((id) => owned(table, id, companyId)),
    ),
  };
}
