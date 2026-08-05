import { Employee, Role } from '../../../shared/types/user.types';
import { Shift } from '../../../shared/types/shift.types';
import { Roster } from '../../../shared/types/roster.types';
import { AvailabilityEntry } from '../../../shared/types/availability.types';
import { ShiftBid, ShiftBidCount } from '../../../shared/types/bid.types';
import {
  Template,
  TemplateRoster,
  TemplateShift,
} from '../../../shared/types/template.types';
import type {
  Plan,
  SubscriptionStatus,
} from '../../../shared/types/billing.types';

// Add Trade type
export interface Trade {
  id: string;
  posted_shift_id: number;
  offered_shift_id: number;
  company_id: string;
  shift_owner_id: string;
  offering_employee_id: string;
  owner_review_status: 'pending' | 'accepted' | 'rejected';
  manager_review_status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  notes: string | null;
  created_at: string;
  shift_start_date: string;
  reviewed_by: string | null;
  rejection_reason?: string | null;
}

/** Company row matching the 002_subscriptions migration columns. */
export interface Company {
  id: string;
  name: string;
  plan: Plan;
  trial_ends_at: string | null;
  subscription_status: SubscriptionStatus;
  stripe_customer_id: string | null;
  created_at: string;
}

// Define a mapping for all mock tables
interface MockTables {
  profiles: Employee;
  shifts: Shift;
  rosters: Roster;
  availabilities: AvailabilityEntry;
  shift_bids: ShiftBid;
  shift_bid_counts: ShiftBidCount;
  templates: Template;
  template_roster: TemplateRoster;
  template_shifts: TemplateShift;
  trades: Trade;
  companies: Company;
}

// Strongly typed mock data storage
export const mockData: {
  [K in keyof MockTables]: Map<string, MockTables[K]>;
} = {
  profiles: new Map<string, Employee>(),
  shifts: new Map<string, Shift>(),
  rosters: new Map<string, Roster>(),
  availabilities: new Map<string, AvailabilityEntry>(),
  shift_bids: new Map<string, ShiftBid>(),
  shift_bid_counts: new Map<string, ShiftBidCount>(),
  templates: new Map<string, Template>(),
  template_roster: new Map<string, TemplateRoster>(),
  template_shifts: new Map<string, TemplateShift>(),
  trades: new Map<string, Trade>(),
  companies: new Map<string, Company>(),
};

// Seed initial test data
export function seedMockData(): void {
  mockData.profiles.set('test-user-123', {
    id: 'test-user-123',
    first_name: 'Test',
    last_name: 'User',
    role: Role.Employee,
    employment_type: 'full-time',
    company_id: 'test-company-123',
    created_at: new Date().toISOString(),
  });

  mockData.profiles.set('manager-user-456', {
    id: 'manager-user-456',
    role: Role.Manager,
    company_id: 'test-company-123',
    first_name: 'Manager',
    last_name: 'User',
    created_at: new Date().toISOString(),
    employment_type: 'full-time',
  });

  // Seed a default-active company so tests pass the subscription gate (#9).
  mockData.companies.set('test-company-123', {
    id: 'test-company-123',
    name: 'Test Company',
    plan: 'pro',
    subscription_status: 'active',
    trial_ends_at: null,
    stripe_customer_id: null,
    created_at: new Date().toISOString(),
  });
}

// Reset data between tests
export function resetMockData(): void {
  (Object.keys(mockData) as (keyof MockTables)[]).forEach((key) => {
    mockData[key].clear();
  });
  seedMockData();
}

// ======================
// Generic QueryBuilder
// ======================
class MockQueryBuilder<K extends keyof MockTables> {
  private table: K;
  private filters: {
    field: keyof MockTables[K] | string;
    operator: string;
    value?: unknown;
    values?: unknown[];
    subOperator?: string;
  }[] = [];
  private selectFields = '*';
  private orderField?: keyof MockTables[K];
  private orderAscending = true;
  private orFilters: {
    field: keyof MockTables[K] | string;
    operator: string;
    value?: unknown;
  }[] = [];

  constructor(table: K) {
    this.table = table;
  }

  select(fields: string = '*'): this {
    this.selectFields = fields;
    return this;
  }

  eq(field: keyof MockTables[K], value: unknown): this {
    this.filters.push({ field, operator: 'eq', value });
    return this;
  }

  neq(field: keyof MockTables[K], value: unknown): this {
    this.filters.push({ field, operator: 'neq', value });
    return this;
  }

  gte(field: keyof MockTables[K], value: unknown): this {
    this.filters.push({ field, operator: 'gte', value });
    return this;
  }

  lte(field: keyof MockTables[K], value: unknown): this {
    this.filters.push({ field, operator: 'lte', value });
    return this;
  }

  gt(field: keyof MockTables[K], value: unknown): this {
    this.filters.push({ field, operator: 'gt', value });
    return this;
  }

  lt(field: keyof MockTables[K], value: unknown): this {
    this.filters.push({ field, operator: 'lt', value });
    return this;
  }

  in(field: keyof MockTables[K], values: unknown[]): this {
    this.filters.push({ field, operator: 'in', values });
    return this;
  }

  is(field: keyof MockTables[K], value: unknown): this {
    this.filters.push({ field, operator: 'is', value });
    return this;
  }

  not(field: keyof MockTables[K], operator: string, value: unknown): this {
    this.filters.push({ field, operator: 'not', subOperator: operator, value });
    return this;
  }

  ilike(field: keyof MockTables[K], pattern: string): this {
    this.filters.push({ field, operator: 'ilike', value: pattern });
    return this;
  }

  // Add OR filter support for trade queries
  or(conditions: string): this {
    // Parse conditions like "posted_shift_id.eq.1,offered_shift_id.eq.1"
    const parts = conditions.split(',');
    parts.forEach((part) => {
      const [fieldOp, value] = part.split(/\.eq\.|\.neq\./);
      const operator = part.includes('.eq.') ? 'eq' : 'neq';
      this.orFilters.push({ field: fieldOp, operator, value });
    });
    return this;
  }

  // Add maybeSingle for trade queries
  async maybeSingle(): Promise<{
    data: MockTables[K] | null;
    error: { message: string } | null;
  }> {
    const results = await this.execute();
    if (results.length === 0) {
      return { data: null, error: null };
    }
    return { data: results[0], error: null };
  }

  order(field: keyof MockTables[K], options?: { ascending?: boolean }): this {
    this.orderField = field;
    this.orderAscending = options?.ascending !== false;
    return this;
  }

  async single(): Promise<{
    data: MockTables[K] | null;
    error: { message: string } | null;
  }> {
    const results = await this.execute();
    if (results.length === 0) {
      return { data: null, error: { message: 'No rows found' } };
    }
    return { data: results[0], error: null };
  }

  private async execute(): Promise<MockTables[K][]> {
    const tableData = mockData[this.table];
    let results = Array.from(tableData.values());

    // Apply AND filters
    for (const filter of this.filters) {
      results = results.filter((item) => {
        const value = (item as any)[filter.field];
        switch (filter.operator) {
          case 'eq':
            // Special handling for ID fields - compare as strings and numbers
            if (filter.field === 'id' || String(filter.field).includes('_id')) {
              return (
                String(value) === String(filter.value) ||
                Number(value) === Number(filter.value)
              );
            }
            return value === filter.value;
          case 'neq':
            if (filter.field === 'id' || String(filter.field).includes('_id')) {
              return (
                String(value) !== String(filter.value) &&
                Number(value) !== Number(filter.value)
              );
            }
            return value !== filter.value;
          case 'gte':
            if (
              value instanceof Date ||
              filter.value instanceof Date ||
              (typeof value === 'string' && value.includes('T'))
            ) {
              const dateValue =
                value instanceof Date ? value.toISOString() : String(value);
              const filterDate =
                filter.value instanceof Date
                  ? filter.value.toISOString()
                  : String(filter.value);
              return dateValue >= filterDate;
            }
            return (
              (value as number | string) >= (filter.value as number | string)
            );
          case 'lte':
            return (
              (value as number | string) <= (filter.value as number | string)
            );
          case 'gt':
            return (
              (value as number | string) > (filter.value as number | string)
            );
          case 'lt':
            return (
              (value as number | string) < (filter.value as number | string)
            );
          case 'in':
            if (filter.field === 'id' || String(filter.field).includes('_id')) {
              return (filter.values ?? []).some(
                (v) =>
                  String(v) === String(value) || Number(v) === Number(value),
              );
            }
            return (filter.values ?? []).includes(value);
          case 'is':
            return value === filter.value;
          case 'not':
            if (filter.subOperator === 'is') {
              return value !== filter.value;
            }
            return true;
          case 'ilike': {
            const pattern = String(filter.value)
              .replace(/%/g, '.*')
              .toLowerCase();
            const regex = new RegExp(`^${pattern}$`, 'i');
            return regex.test(String(value ?? ''));
          }
          default:
            return true;
        }
      });
    }

    // Apply OR filters if present
    if (this.orFilters.length > 0) {
      results = results.filter((item) => {
        return this.orFilters.some((filter) => {
          const value = (item as any)[filter.field];
          switch (filter.operator) {
            case 'eq':
              return (
                String(value) === String(filter.value) ||
                Number(value) === Number(filter.value)
              );
            case 'neq':
              return String(value) !== String(filter.value);
            default:
              return false;
          }
        });
      });
    }

    // Apply ordering
    if (this.orderField) {
      results.sort((a, b) => {
        const aVal = a[this.orderField!];
        const bVal = b[this.orderField!];
        if (aVal < bVal) return this.orderAscending ? -1 : 1;
        if (aVal > bVal) return this.orderAscending ? 1 : -1;
        return 0;
      });
    }

    return results;
  }

  async then<TResult>(
    resolve: (_value: { data: MockTables[K][]; error: null }) => TResult,
  ): Promise<TResult> {
    const results = await this.execute();
    return resolve({ data: results, error: null });
  }
}

// ===================
// Insert Builder
// ===================
class MockInsertBuilder<K extends keyof MockTables> {
  private table: K;
  private insertData: MockTables[K];
  private shouldSelect: boolean = false;

  constructor(table: K, data: MockTables[K]) {
    this.table = table;
    this.insertData = data;
  }

  select(_fields: string = '*'): this {
    this.shouldSelect = true;
    return this;
  }

  async single(): Promise<{
    data: MockTables[K] | null;
    error: { message: string } | null;
  }> {
    const tableData = mockData[this.table];
    if (!tableData) {
      return { data: null, error: { message: 'Table not found' } };
    }

    const id =
      (this.insertData as any).id ||
      `${String(this.table)}-${Date.now()}-${Math.random()}`;
    const newItem = {
      ...this.insertData,
      ...((this.insertData as any).id ? {} : { id }),
      created_at:
        (this.insertData as any).created_at || new Date().toISOString(),
    } as MockTables[K];
    tableData.set(String(id), newItem);
    return { data: newItem, error: null };
  }

  async then<TResult>(
    resolve: (_value: {
      data: MockTables[K] | null;
      error: { message: string } | null;
    }) => TResult,
  ): Promise<TResult> {
    const result = await this.single();
    return resolve(result);
  }
}

// ===================
// Update Builder
// ===================
class MockUpdateBuilder<K extends keyof MockTables> {
  private table: K;
  private updateData: Partial<MockTables[K]>;
  private filters: {
    field: keyof MockTables[K] | string;
    operator: string;
    value: unknown;
  }[] = [];
  private orFilters: {
    field: keyof MockTables[K] | string;
    operator: string;
    value?: unknown;
  }[] = [];
  private shouldSelect: boolean = false;

  constructor(table: K, data: Partial<MockTables[K]>) {
    this.table = table;
    this.updateData = data;
  }

  eq(field: keyof MockTables[K], value: unknown): this {
    this.filters.push({ field, operator: 'eq', value });
    return this;
  }

  neq(field: keyof MockTables[K], value: unknown): this {
    this.filters.push({ field, operator: 'neq', value });
    return this;
  }

  or(conditions: string): this {
    const parts = conditions.split(',');
    parts.forEach((part) => {
      const [fieldOp, value] = part.split(/\.eq\./);
      this.orFilters.push({ field: fieldOp, operator: 'eq', value });
    });
    return this;
  }

  select(_fields: string = '*'): this {
    this.shouldSelect = true;
    return this;
  }

  async single(): Promise<{
    data: MockTables[K] | null;
    error: { message: string } | null;
  }> {
    const result = await this.then((r) => r);
    if (result.data.length === 0) {
      return { data: null, error: { message: 'No rows found' } };
    }
    return { data: result.data[0], error: null };
  }

  async then<TResult>(
    resolve: (_value: { data: MockTables[K][]; error: null }) => TResult,
  ): Promise<TResult> {
    const tableData = mockData[this.table];
    const items = Array.from(tableData.values());

    const matching = items.filter((item) => {
      // Check AND filters
      const andMatch = this.filters.every((filter) => {
        const value = (item as any)[filter.field];
        if (filter.operator === 'eq') {
          return (
            String(value) === String(filter.value) ||
            Number(value) === Number(filter.value)
          );
        }
        if (filter.operator === 'neq') {
          return String(value) !== String(filter.value);
        }
        return true;
      });

      // Check OR filters if present
      if (this.orFilters.length > 0) {
        const orMatch = this.orFilters.some((filter) => {
          const value = (item as any)[filter.field];
          return (
            String(value) === String(filter.value) ||
            Number(value) === Number(filter.value)
          );
        });
        return andMatch && orMatch;
      }

      return andMatch;
    });

    matching.forEach((item) => {
      const updated = { ...item, ...this.updateData };
      tableData.set((item as any).id, updated);
    });

    return resolve({ data: matching, error: null });
  }
}

// ===================
// Delete Builder
// ===================
class MockDeleteBuilder<K extends keyof MockTables> {
  private table: K;
  private filters: {
    field: keyof MockTables[K];
    operator: string;
    value: unknown;
  }[] = [];
  private shouldSelect: boolean = false;

  constructor(table: K) {
    this.table = table;
  }

  eq(field: keyof MockTables[K], value: unknown): this {
    this.filters.push({ field, operator: 'eq', value });
    return this;
  }

  select(_fields: string = '*'): this {
    this.shouldSelect = true;
    return this;
  }

  async single(): Promise<{
    data: MockTables[K] | null;
    error: { message: string } | null;
  }> {
    const result = await this.then((r) => r);
    if (result.data.length === 0) {
      return { data: null, error: { message: 'No rows found' } };
    }
    return { data: result.data[0], error: null };
  }

  async then<TResult>(
    resolve: (_value: { data: MockTables[K][]; error: null }) => TResult,
  ): Promise<TResult> {
    const tableData = mockData[this.table];
    const entries = Array.from(tableData.entries());
    const toDelete = entries.filter(([_, item]) =>
      this.filters.every((filter) => {
        const value = (item as any)[filter.field];
        if (filter.operator === 'eq') {
          return (
            String(value) === String(filter.value) ||
            Number(value) === Number(filter.value)
          );
        }
        return true;
      }),
    );

    toDelete.forEach(([id]) => {
      tableData.delete(id);
    });

    return resolve({ data: toDelete.map(([_, item]) => item), error: null });
  }
}

// ===================
// Upsert Builder (keep existing)
// ===================
class MockUpsertBuilder<K extends keyof MockTables> {
  private table: K;
  private upsertData: MockTables[K];
  private conflictColumns: string[] = [];
  private ignoreDupes: boolean = false;
  private shouldSelect: boolean = false;

  constructor(table: K, data: MockTables[K]) {
    this.table = table;
    this.upsertData = data;
  }

  select(_fields: string = '*'): this {
    this.shouldSelect = true;
    return this;
  }

  async then<TResult>(
    resolve: (_value: {
      data: MockTables[K][];
      error: { message: string } | null;
      status: number;
    }) => TResult,
  ): Promise<TResult> {
    const tableData = mockData[this.table];
    let existingId: string | null = null;

    if (this.conflictColumns.length > 0) {
      for (const [id, item] of tableData.entries()) {
        const matches = this.conflictColumns.every(
          (col) => (item as any)[col] === (this.upsertData as any)[col],
        );
        if (matches) {
          existingId = id;
          break;
        }
      }
    }

    if (existingId && this.ignoreDupes) {
      return resolve({ data: [], error: null, status: 200 });
    }

    if (existingId) {
      const updated = { ...tableData.get(existingId), ...this.upsertData };
      tableData.set(existingId, updated as MockTables[K]);
      return resolve({
        data: this.shouldSelect ? [updated as MockTables[K]] : [],
        error: null,
        status: 200,
      });
    }

    const id =
      (this.upsertData as any).id ||
      `${String(this.table)}-${Date.now()}-${Math.random()}`;
    const newItem = {
      ...this.upsertData,
      ...((this.upsertData as any).id ? {} : { id }),
      created_at: new Date().toISOString(),
    } as MockTables[K];
    tableData.set(String(id), newItem);
    return resolve({
      data: this.shouldSelect ? [newItem] : [],
      error: null,
      status: 201,
    });
  }
}

// ===================
// Main Mock Supabase
// ===================
export const mockSupabase = {
  from<K extends keyof MockTables>(table: K) {
    return {
      select: (fields?: string) => new MockQueryBuilder(table).select(fields),
      insert: (data: MockTables[K]) => new MockInsertBuilder(table, data),
      update: (data: Partial<MockTables[K]>) =>
        new MockUpdateBuilder(table, data),
      delete: () => new MockDeleteBuilder(table),
      upsert: (
        data: MockTables[K],
        options?: { onConflict?: string; ignoreDuplicates?: boolean },
      ) => {
        const builder = new MockUpsertBuilder(table, data);
        if (options?.onConflict) {
          (builder as any).conflictColumns = options.onConflict
            .split(',')
            .map((s) => s.trim());
        }
        if (options?.ignoreDuplicates) {
          (builder as any).ignoreDupes = true;
        }
        return builder;
      },
    };
  },
};

// Initialize mock data
seedMockData();

// Mock the actual database module
jest.mock('../../src/utils/database', () => ({
  supabase: mockSupabase,
}));
