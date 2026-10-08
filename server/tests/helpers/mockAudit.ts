/**
 * Keeps the audit trail's database access out of every test that does not
 * mean to test it. Services record audit events after each shift write, so
 * without this a test of ShiftService would reach for a database pool.
 *
 * Imported by tests/setup.ts. A suite that tests the audit service or the
 * repository declares its own jest.mock for the same module, which replaces
 * this one for that file.
 */
jest.mock('../../src/data-access/audit.repository', () => ({
  insertAuditEvent: jest.fn(async () => 1),
  getProfileLabels: jest.fn(async () => new Map<string, string>()),
  listAuditEvents: jest.fn(async () => []),
  purgeAuditEventsBefore: jest.fn(async () => 0),
}));
