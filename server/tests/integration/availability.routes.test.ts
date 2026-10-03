import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { authHeaders } from '../helpers/testUtils';
import { mockData, resetMockData } from '../helpers/mockDatabase';
import {
  AvailabilityEntry,
  RepeatOptions,
} from '../../../shared/types/availability.types';
import { Employee, Role } from '../../../shared/types/user.types';
import { createTestAvailability, createTestUser } from '../helpers/factories';

// Ownership checks answer from the in-memory tables, like every other
// repository here.
jest.mock('../../src/data-access/tenancy.repository', () =>
  jest.requireActual('../helpers/tenancyMock').tenancyMock(),
);

jest.mock('../../src/middleware/auth.middleware.ts', () => ({
  requireAuth: (req: Request, res: Response, next: NextFunction) => {
    const employeeId = req.headers['x-employee-id'] as string;
    if (!employeeId) {
      return res.status(401).json({ error: 'Unauthorized: Missing token' });
    }

    const { mockData: data } = jest.requireActual('../helpers/mockDatabase');
    const user = data.profiles.get(employeeId);

    if (!user) {
      return res.status(401).json({ error: 'Unauthorized: Profile not found' });
    }

    (req as any).user = user;
    next();
  },
}));

// Repeats are stepped on the venue's clock, read from company settings.
jest.mock('../../src/data-access/settings.repository', () => {
  const { testCompanySettings } = jest.requireActual('../helpers/mockSettings');
  return {
    getCompanySettings: jest.fn(async (companyId: string) =>
      testCompanySettings(companyId),
    ),
  };
});

// Mock the availability repository (backed by in-memory mockData) so the
// availability service does not hit the undefined Postgres pool in tests.
jest.mock('../../src/data-access/availability.repository', () => {
  const { mockData } = jest.requireActual(
    '../helpers/mockDatabase',
  ) as typeof import('../helpers/mockDatabase');

  type AvailabilityEntry =
    import('../../../shared/types/availability.types').AvailabilityEntry;

  const genId = () =>
    `avail-${Date.now()}-${Math.random().toString(36).substring(7)}`;

  return {
    getEmployeesByCompany: jest.fn(async (company_id: string) => {
      return Array.from(mockData.profiles.values())
        .filter((p) => p.company_id === company_id)
        .map((p) => ({
          id: p.id,
          role: p.role,
          first_name: p.first_name,
          last_name: p.last_name,
        }));
    }),

    getAvailabilitiesByEmployeesAndDateRange: jest.fn(
      async (employee_ids: string[], startISO: string, endISO: string) => {
        const start = new Date(startISO).getTime();
        const end = new Date(endISO).getTime();
        return Array.from(mockData.availabilities.values())
          .filter(
            (a) =>
              employee_ids.includes(a.employee_id) &&
              new Date(a.start).getTime() >= start &&
              new Date(a.start).getTime() <= end,
          )
          .map((a) => ({
            id: a.id,
            employee_id: a.employee_id,
            start: a.start,
            end: a.end,
          }));
      },
    ),

    getAvailabilities: jest.fn(
      async (employeeIds: string[], startDate: string, endDate: string) => {
        const start = new Date(startDate).getTime();
        const end = new Date(endDate).getTime();
        return Array.from(mockData.availabilities.values()).filter(
          (a) =>
            employeeIds.includes(a.employee_id) &&
            new Date(a.start).getTime() >= start &&
            new Date(a.start).getTime() <= end,
        );
      },
    ),

    getAvailabilitiesByEmployee: jest.fn(async (employeeId: string) => {
      return Array.from(mockData.availabilities.values()).filter(
        (a) => a.employee_id === employeeId,
      );
    }),

    createAvailability: jest.fn(
      async (
        availability: Partial<AvailabilityEntry> & {
          employee_id: string;
          start: string;
          end: string;
          repeat: import('../../../shared/types/availability.types').RepeatOptions;
        },
      ) => {
        const id = availability.id || genId();
        const entry: AvailabilityEntry = {
          id,
          employee_id: availability.employee_id,
          start: availability.start,
          end: availability.end,
          full_day: availability.full_day ?? false,
          repeat: availability.repeat,
          repeat_end: availability.repeat_end,
          parent_id: availability.parent_id ?? null,
          company_id: availability.company_id as string,
        };
        mockData.availabilities.set(id, entry);
        return entry;
      },
    ),

    deleteAvailabilities: jest.fn(async (ids: string[]) => {
      const deleted: AvailabilityEntry[] = [];
      ids.forEach((id) => {
        const entry = mockData.availabilities.get(id);
        if (entry) {
          deleted.push(entry);
          mockData.availabilities.delete(id);
        }
      });
      return deleted;
    }),

    updateAvailability: jest.fn(
      async (availability: Partial<AvailabilityEntry> & { id: string }) => {
        const existing = mockData.availabilities.get(availability.id);
        if (!existing) return null;
        const updated = { ...existing, ...availability };
        mockData.availabilities.set(availability.id, updated);
        return updated;
      },
    ),

    getAvailabilitySeries: jest.fn(async (id: string) => {
      return Array.from(mockData.availabilities.values()).filter(
        (a) => a.id === id || a.parent_id === id,
      );
    }),
  };
});

import availRoutes from '../../src/routes/availability.routes';

const app = express();
app.use(express.json());
app.use('/availability', availRoutes);

describe('Availability Routes Integration Tests', () => {
  let testEmployee: Employee;

  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    resetMockData();
    testEmployee = createTestUser({
      id: 'test-employee-123',
      role: Role.Employee,
      company_id: 'test-company-123',
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
    (console.error as jest.Mock).mockRestore();
  });

  describe('GET /availability', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app).get('/availability');

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('Unauthorized');
    });
    it('should return availabilities for month, including the buffer availabilities before/after the month', async () => {
      const before = createTestAvailability({
        id: 'avail-before',
        employee_id: testEmployee.id,
        company_id: testEmployee.company_id,
        start: new Date('2025-10-28T09:00:00Z').toISOString(),
        end: new Date('2025-10-28T17:00:00Z').toISOString(),
      });

      const inside = createTestAvailability({
        id: 'avail-inside',
        employee_id: testEmployee.id,
        company_id: testEmployee.company_id,
        start: new Date('2025-11-10T09:00:00Z').toISOString(),
        end: new Date('2025-11-10T17:00:00Z').toISOString(),
      });

      const after = createTestAvailability({
        id: 'avail-after',
        employee_id: testEmployee.id,
        company_id: testEmployee.company_id,
        start: new Date('2025-12-05T09:00:00Z').toISOString(),
        end: new Date('2025-12-05T17:00:00Z').toISOString(),
      });

      const response = await request(app)
        .get('/availability')
        .query({ month: '11', year: '2025' })
        .set(authHeaders(testEmployee.id));

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      const empAvail = response.body.data[testEmployee.id];
      expect(Array.isArray(empAvail)).toBe(true);

      const starts = empAvail.map((a: any) => new Date(a.start).toISOString());
      expect(starts).toContain(before.start);
      expect(starts).toContain(inside.start);
      expect(starts).toContain(after.start);
    });
  });

  describe('POST /availability', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app).post('/availability');

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should return 400 if there are missing fields', async () => {
      const response = await request(app)
        .post('/availability')
        .set(authHeaders(testEmployee.id))
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Missing required fields');
    });

    it('should return 400 if field/s are invalid (year is out of range)', async () => {
      const start = '0500-01-01T09:00:00Z';
      const end = '0500-01-01T17:00:00Z';
      const response = await request(app)
        .post('/availability')
        .set(authHeaders(testEmployee.id))
        .send({
          start,
          end,
          full_day: false,
          repeat: RepeatOptions.None,
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Invalid year in date');
    });

    it('should return 400 if field/s are invalid (repeat end is before start date)', async () => {
      const start = '2027-11-10T09:00:00Z';
      const end = '2027-11-10T17:00:00Z';
      const repeat_end = '2027-11-09T17:00:00Z';
      const response = await request(app)
        .post('/availability')
        .set(authHeaders(testEmployee.id))
        .send({
          start,
          end,
          full_day: false,
          repeat: RepeatOptions.Daily,
          repeat_end,
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain(
        'Repeat end date must be after start date',
      );
    });

    it('should return 400 if field/s are invalid (end is before start)', async () => {
      const start = '2027-11-11T09:00:00Z';
      const end = '2027-11-10T17:00:00Z';
      const response = await request(app)
        .post('/availability')
        .set(authHeaders(testEmployee.id))
        .send({
          start,
          end,
          full_day: false,
          repeat: RepeatOptions.None,
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain(
        'Start date must be before end date',
      );
    });
    it('should prevent creating an availability if there is an overlap', async () => {
      // create an existing availability
      createTestAvailability({
        id: 'existing-avail',
        employee_id: testEmployee.id,
        company_id: testEmployee.company_id,
        start: new Date('2027-11-10T09:00:00Z').toISOString(),
        end: new Date('2027-11-10T17:00:00Z').toISOString(),
      });

      // try to create overlapping availability
      const response = await request(app)
        .post('/availability')
        .set(authHeaders(testEmployee.id))
        .send({
          start: new Date('2027-11-10T12:00:00Z').toISOString(),
          end: new Date('2027-11-10T20:00:00Z').toISOString(),
          full_day: false,
          repeat: RepeatOptions.None,
        });

      // expect 500 to be thrown
      expect(response.status).toBe(500);
      expect(response.body.error).toContain(
        'You already have availability during this time',
      );
    });

    it('should create a new availability successfully', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 2);
      const start = new Date(tomorrow);
      start.setUTCHours(9, 0, 0, 0);
      const end = new Date(tomorrow);
      end.setUTCHours(17, 0, 0, 0);

      const response = await request(app)
        .post('/availability')
        .set(authHeaders(testEmployee.id))
        .send({
          start: start.toISOString(),
          end: end.toISOString(),
          full_day: false,
          repeat: RepeatOptions.None,
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });

    it('should create a new repeat availability successfully', async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() + 2);
      startDate.setUTCHours(9, 0, 0, 0);
      const endDate = new Date(startDate);
      endDate.setUTCHours(17, 0, 0, 0);
      const repeatEnd = new Date(startDate);
      repeatEnd.setDate(repeatEnd.getDate() + 7);

      const response = await request(app)
        .post('/availability')
        .set(authHeaders(testEmployee.id))
        .send({
          start: startDate.toISOString(),
          end: endDate.toISOString(),
          full_day: false,
          repeat: RepeatOptions.Daily,
          repeat_end: repeatEnd.toISOString(),
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('DELETE /availability/:id', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app).delete('/availability/1');

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should prevent deleting an availability if availability was for today', async () => {
      const today = new Date();
      const start = new Date(today);
      start.setUTCHours(9, 0, 0, 0);
      const end = new Date(today);
      end.setUTCHours(17, 0, 0, 0);

      const avail = createTestAvailability({
        id: 'today-1',
        employee_id: testEmployee.id,
        company_id: testEmployee.company_id,
        start: start.toISOString(),
        end: end.toISOString(),
      });

      const response = await request(app)
        .delete(`/availability/${avail.id}`)
        .set(authHeaders(testEmployee.id));

      expect(response.status).toBe(500);
      expect(response.body.error).toContain('Cannot delete availability');
    });

    it('should prevent deleting an availability if availability was in the past', async () => {
      const past = new Date();
      past.setDate(past.getDate() - 5);
      past.setUTCHours(9, 0, 0, 0);
      const end = new Date(past);
      end.setUTCHours(17, 0, 0, 0);

      const avail = createTestAvailability({
        id: 'past-1',
        employee_id: testEmployee.id,
        company_id: testEmployee.company_id,
        start: past.toISOString(),
        end: end.toISOString(),
      });

      const response = await request(app)
        .delete(`/availability/${avail.id}`)
        .set(authHeaders(testEmployee.id));

      expect(response.status).toBe(500);
      expect(response.body.error).toContain('Cannot delete availability');
    });
  });

  describe('PATCH /availability/:id', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app).patch('/availability/1');

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should return 400 if there are missing fields', async () => {
      const future = new Date();
      future.setDate(future.getDate() + 2);
      future.setUTCHours(9, 0, 0, 0);
      const end = new Date(future);
      end.setUTCHours(17, 0, 0, 0);

      const avail = createTestAvailability({
        id: 'patch-1',
        employee_id: testEmployee.id,
        company_id: testEmployee.company_id,
        start: future.toISOString(),
        end: end.toISOString(),
      });

      const response = await request(app)
        .patch(`/availability/${avail.id}`)
        .set(authHeaders(testEmployee.id))
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Missing required fields');
    });

    it('should prevent editing an availability if availability was in the past', async () => {
      const pastStart = new Date();
      pastStart.setDate(pastStart.getDate() - 1);
      pastStart.setUTCHours(9, 0, 0, 0);

      const pastEnd = new Date(pastStart);
      pastEnd.setUTCHours(17, 0, 0, 0);

      const availability: AvailabilityEntry = {
        id: 'past-avail',
        employee_id: testEmployee.id,
        company_id: testEmployee.company_id,
        start: pastStart.toISOString(),
        end: pastEnd.toISOString(),
        full_day: false,
        repeat: RepeatOptions.None,
        repeat_end: undefined,
        parent_id: null,
      };

      mockData.availabilities.set(availability.id, availability);

      const response = await request(app)
        .patch(`/availability/${availability.id}`)
        .set(authHeaders(testEmployee.id))
        .send({
          start: pastStart.toISOString(),
          end: pastEnd.toISOString(),
          full_day: false,
          repeat: RepeatOptions.None,
        });

      expect(response.status).toBe(500);
    });

    it('should edit an availability successfully', async () => {
      const future = new Date();
      future.setDate(future.getDate() + 2);
      future.setUTCHours(9, 0, 0, 0);
      const end = new Date(future);
      end.setUTCHours(17, 0, 0, 0);

      const avail = createTestAvailability({
        id: 'update-1',
        employee_id: testEmployee.id,
        company_id: testEmployee.company_id,
        start: future.toISOString(),
        end: end.toISOString(),
        repeat: RepeatOptions.None,
      });

      const newStart = new Date(future);
      newStart.setUTCHours(10, 0, 0, 0);
      const newEnd = new Date(future);
      newEnd.setUTCHours(18, 0, 0, 0);

      const response = await request(app)
        .patch(`/availability/${avail.id}`)
        .set(authHeaders(testEmployee.id))
        .send({
          start: newStart.toISOString(),
          end: newEnd.toISOString(),
          full_day: false,
          repeat: RepeatOptions.None,
        });

      expect(response.status).toBe(200);
    });
  });
});
