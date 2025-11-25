import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { authHeaders } from '../helpers/testUtils';
import { resetMockData } from '../helpers/mockDatabase';
import { createTestUser, createTestShift } from '../helpers/factories';
import { Role, Employee } from '../../../shared/types/user.types';
import { Shift } from '../../../shared/types/shift.types';

// Mock ComplianceService BEFORE importing controllers
jest.mock('../../src/services/compliance.service', () => ({
  ComplianceService: {
    checkShiftCompliance: jest.fn(() => ({
      compliant: true,
      warnings: [],
    })),
  },
}));

// Mock the middleware BEFORE importing routes
jest.mock('../../src/middleware/auth.middleware', () => ({
  requireAuth: (req: Request, res: Response, next: NextFunction) => {
    const employeeId = req.headers['x-employee-id'] as string;
    if (!employeeId) {
      return res.status(401).json({ error: 'Unauthorized: Missing token' });
    }

    // Use dynamic import to get mockData
    const { mockData: data } = jest.requireActual('../helpers/mockDatabase');
    const user = data.profiles.get(employeeId);

    if (!user) {
      return res.status(401).json({ error: 'Unauthorized: Profile not found' });
    }

    (req as any).user = user;
    next();
  },
}));

jest.mock('../../src/middleware/rbac.middleware', () => ({
  requireRole: (...allowed: Role[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
      const role = (req as any).user?.role;
      if (!role || !allowed.includes(role)) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      next();
    };
  },
}));

// NOW import routes after mocking
import shiftRoutes from '../../src/routes/shift.routes';

// Create test app
const app = express();
app.use(express.json());
app.use('/shifts', shiftRoutes);

describe('Shift Routes Integration Tests', () => {
  let testUser: Employee;
  let managerUser: Employee;

  beforeEach(() => {
    resetMockData();
    testUser = createTestUser({
      id: 'test-user-123',
      role: Role.Employee,
      company_id: 'test-company-123',
    });
    managerUser = createTestUser({
      id: 'manager-user-456',
      role: Role.Manager,
      company_id: 'test-company-123',
    });
  });

  describe('GET /shifts/my-shifts', () => {
    it('should return 401 without authentication', async () => {
      const response = await request(app).get('/shifts/my-shifts');

      expect(response.status).toBe(401);
      expect(response.body.error).toContain('Unauthorized');
    });

    it('should return user shifts with authentication', async () => {
      createTestShift({
        employee_id: testUser.id,
        company_id: testUser.company_id,
        status: 'scheduled',
      });
      createTestShift({
        employee_id: testUser.id,
        company_id: testUser.company_id,
        time_start: new Date('2025-11-02T09:00:00Z'),
        time_end: new Date('2025-11-02T17:00:00Z'),
        status: 'scheduled',
      });

      const response = await request(app)
        .get('/shifts/my-shifts')
        .set(authHeaders(testUser.id));

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('GET /shifts/department', () => {
    it('should return 403 for non-manager users', async () => {
      const response = await request(app)
        .get('/shifts/department')
        .set(authHeaders(testUser.id));

      expect(response.status).toBe(403);
    });

    it('should return department shifts for managers', async () => {
      createTestShift({
        company_id: managerUser.company_id,
        status: 'scheduled',
      });
      createTestShift({
        company_id: managerUser.company_id,
        status: 'scheduled',
      });

      const response = await request(app)
        .get('/shifts/department')
        .set(authHeaders(managerUser.id));

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
    });
  });

  describe('GET /shifts/employee/:employee_id', () => {
    it('should return 403 for non-manager users', async () => {
      const response = await request(app)
        .get(`/shifts/employee/${testUser.id}`)
        .set(authHeaders(testUser.id));

      expect(response.status).toBe(403);
    });

    it('should return shifts for specific employee (manager access)', async () => {
      createTestShift({
        employee_id: testUser.id,
        status: 'scheduled',
      });

      const response = await request(app)
        .get(`/shifts/employee/${testUser.id}`)
        .set(authHeaders(managerUser.id));

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
    });
  });

  describe('POST /shifts/create', () => {
    it('should return 403 for non-manager users', async () => {
      const newShift = {
        start_time: '2025-11-01T09:00:00Z',
        end_time: '2025-11-01T17:00:00Z',
        role: Role.Employee,
        rosterId: 1,
        creatorId: testUser.id,
        companyId: testUser.company_id,
      };

      const response = await request(app)
        .post('/shifts/create')
        .set(authHeaders(testUser.id))
        .send(newShift);

      expect(response.status).toBe(403);
    });

    it('should reject shift with invalid time range', async () => {
      const invalidShift = {
        start_time: '2025-11-01T17:00:00Z',
        end_time: '2025-11-01T09:00:00Z',
        role: Role.Employee,
        rosterId: 1,
        creatorId: managerUser.id,
        companyId: managerUser.company_id,
      };

      const response = await request(app)
        .post('/shifts/create')
        .set(authHeaders(managerUser.id))
        .send(invalidShift);

      expect(response.status).toBe(400);
    });
  });

  describe('PATCH /shifts/assignShift', () => {
    it('should return 403 for non-manager users', async () => {
      const shift: Shift = createTestShift({ employee_id: null as any });
      const shiftId = parseInt(shift.id);

      const response = await request(app)
        .patch('/shifts/assignShift')
        .set(authHeaders(testUser.id))
        .send({ shiftId, employeeId: testUser.id });

      expect(response.status).toBe(403);
    });

    it('should assign shift to employee for managers', async () => {
      const shift: Shift = createTestShift({ employee_id: null as any });
      const shiftId = parseInt(shift.id);

      const response = await request(app)
        .patch('/shifts/assignShift')
        .set(authHeaders(managerUser.id))
        .send({ shiftId, employeeId: testUser.id });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
    });
  });

  describe('GET /shifts/unassigned', () => {
    it('should return unassigned shifts for authenticated users', async () => {
      createTestShift({
        employee_id: null as any,
        company_id: testUser.company_id,
        time_start: new Date('2025-11-01T09:00:00Z'),
      });
      createTestShift({
        employee_id: null as any,
        company_id: testUser.company_id,
        time_start: new Date('2025-11-15T09:00:00Z'),
      });

      const response = await request(app)
        .get('/shifts/unassigned')
        .query({
          month: 11,
          year: 2025,
          company_id: testUser.company_id, // Added missing parameter
        })
        .set(authHeaders(testUser.id));

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
    });
  });

  describe('PATCH /shifts/bulk-assign', () => {
    it('should return 403 for non-manager users', async () => {
      const response = await request(app)
        .patch('/shifts/bulk-assign')
        .set(authHeaders(testUser.id))
        .send({ assignments: [] });

      expect(response.status).toBe(403);
    });

    it('should bulk assign shifts for managers', async () => {
      const shift1: Shift = createTestShift({ employee_id: null as any });
      const shift2: Shift = createTestShift({ employee_id: null as any });

      const response = await request(app)
        .patch('/shifts/bulk-assign')
        .set(authHeaders(managerUser.id))
        .send({
          assignments: [
            { shift_id: parseInt(shift1.id), employee_id: testUser.id },
            { shift_id: parseInt(shift2.id), employee_id: testUser.id },
          ],
        });

      expect(response.status).toBe(200);
    });
  });

  describe('GET /shifts/search', () => {
    it('should return 403 for non-manager users', async () => {
      const response = await request(app)
        .get('/shifts/search')
        .query({ name: 'Test' })
        .set(authHeaders(testUser.id));

      expect(response.status).toBe(403);
    });

    it('should search shifts by employee name for managers', async () => {
      const response = await request(app)
        .get('/shifts/search')
        .query({ name: 'Test' })
        .set(authHeaders(managerUser.id));

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
    });
  });
});
