import { Employee, Role } from '../../../shared/types/user.types';
import { Shift } from '../../../shared/types/shift.types';
import { Roster } from '../../../shared/types/roster.types';
import { AvailabilityEntry } from '../../../shared/types/availability.types';
import { ShiftBid, ShiftBidCount } from '../../../shared/types/bid.types';
import {
  Template,
  TemplateRoster,
  TemplateShift,
  enumStatus,
} from '../../../shared/types/template.types';

// Define a mapping for all mock tables
interface MockTables {
  profiles: Employee;
  shifts: Shift;
  rosters: Roster;
  availability: AvailabilityEntry;
  shift_bids: ShiftBid;
  shift_bid_counts: ShiftBidCount;
  templates: Template;
  template_roster: TemplateRoster;
  template_shifts: TemplateShift;
}

// Strongly typed mock data storage
export const mockData: {
  [K in keyof MockTables]: Map<string, MockTables[K]>;
} = {
  profiles: new Map<string, Employee>(),
  shifts: new Map<string, Shift>(),
  rosters: new Map<string, Roster>(),
  availability: new Map<string, AvailabilityEntry>(),
  shift_bids: new Map<string, ShiftBid>(),
  shift_bid_counts: new Map<string, ShiftBidCount>(),
  templates: new Map<string, Template>(),
  template_roster: new Map<string, TemplateRoster>(),
  template_shifts: new Map<string, TemplateShift>(),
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
    field: keyof MockTables[K];
    operator: string;
    value?: unknown;
    values?: unknown[];
    subOperator?: string;
  }[] = [];
  private selectFields = '*';
  private orderField?: keyof MockTables[K];
  private orderAscending = true;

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

    // Apply filters
    for (const filter of this.filters) {
      results = results.filter((item) => {
        const value = item[filter.field];
        switch (filter.operator) {
          case 'eq':
            // Special handling for ID fields - compare as strings
            if (filter.field === 'id') {
              return String(value) === String(filter.value);
            }
            return value === filter.value;
          case 'neq':
            if (filter.field === 'id') {
              return String(value) !== String(filter.value);
            }
            return value !== filter.value;
          case 'gte':
            // Handle Date comparisons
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
            // Handle ID fields which might be string vs number
            if (filter.field === 'id') {
              return (filter.values ?? []).some(
                (v) => String(v) === String(value),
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
// Mock insert builder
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
      created_at: new Date().toISOString(),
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
// Upsert Builder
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

    // Check if item already exists based on conflict columns or composite key
    let existingId: string | null = null;

    if (this.conflictColumns.length > 0) {
      // Find existing item based on conflict columns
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
      // Duplicate exists and we're ignoring it - return empty array
      return resolve({ data: [], error: null, status: 200 });
    }

    if (existingId) {
      // Update existing item
      const updated = { ...tableData.get(existingId), ...this.upsertData };
      tableData.set(existingId, updated as MockTables[K]);
      return resolve({
        data: this.shouldSelect ? [updated as MockTables[K]] : [],
        error: null,
        status: 200,
      });
    }

    // Insert new item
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
// Update Builder
// ===================
class MockUpdateBuilder<K extends keyof MockTables> {
  private table: K;
  private updateData: Partial<MockTables[K]>;
  private filters: { field: keyof MockTables[K]; value: unknown }[] = [];

  constructor(table: K, data: Partial<MockTables[K]>) {
    this.table = table;
    this.updateData = data;
  }

  eq(field: keyof MockTables[K], value: unknown): this {
    this.filters.push({ field, value });
    return this;
  }

  select(_fields: string = '*'): this {
    return this;
  }

  async then<TResult>(
    resolve: (_value: { data: MockTables[K][]; error: null }) => TResult,
  ): Promise<TResult> {
    const tableData = mockData[this.table];
    const items = Array.from(tableData.values());
    const matching = items.filter((item) =>
      this.filters.every((filter) => item[filter.field] === filter.value),
    );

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
  private filters: { field: keyof MockTables[K]; value: unknown }[] = [];

  constructor(table: K) {
    this.table = table;
  }

  eq(field: keyof MockTables[K], value: unknown): this {
    this.filters.push({ field, value });
    return this;
  }

  async then<TResult>(
    resolve: (_value: { data: MockTables[K][]; error: null }) => TResult,
  ): Promise<TResult> {
    const tableData = mockData[this.table];
    const entries = Array.from(tableData.entries());
    const toDelete = entries.filter(([_, item]) =>
      this.filters.every((filter) => item[filter.field] === filter.value),
    );

    toDelete.forEach(([id]) => {
      tableData.delete(id);
    });

    return resolve({ data: toDelete.map(([_, item]) => item), error: null });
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
