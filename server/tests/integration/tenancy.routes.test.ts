import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { authHeaders } from '../helpers/testUtils';
import { mockData, resetMockData } from '../helpers/mockDatabase';
import { createTestRoster, createTestUser } from '../helpers/factories';
import { Employee, Role } from '../../../shared/types/user.types';
import { AuthRequest } from '../../src/types/auth-request';

// Cross-company access for the routes that had no company check at all:
// rosters, role changes and profiles. Every id here belongs to another
// company; each must be answered as if it did not exist, and nothing of the
// other company's may change.

jest.mock('../../src/data-access/tenancy.repository', () =>
  jest.requireActual('../helpers/tenancyMock').tenancyMock(),
);

jest.mock('../../src/middleware/auth.middleware', () => ({
  requireAuth: (req: Request, res: Response, next: NextFunction) => {
    const employeeId = req.headers['x-employee-id'] as string;
    const { mockData: data } = jest.requireActual<
      typeof import('../helpers/mockDatabase')
    >('../helpers/mockDatabase');
    const user = data.profiles.get(employeeId);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    (req as AuthRequest).user = user;
    next();
  },
}));

jest.mock('../../src/data-access/roster.repository', () => {
  const { mockData: data } = jest.requireActual<
    typeof import('../helpers/mockDatabase')
  >('../helpers/mockDatabase');
  return {
    getRosterFromId: jest.fn(async (id: string) =>
      data.rosters.has(String(id)) ? [data.rosters.get(String(id))] : [],
    ),
    deleteRoster: jest.fn(async (id: string) => {
      data.rosters.delete(String(id));
    }),
    getRoster: jest.fn(async (_date: string, companyId: string) =>
      Array.from(data.rosters.values()).filter(
        (r) => r.company_id === companyId,
      ),
    ),
    updateRoster: jest.fn(async () => ({})),
    insertRoster: jest.fn(async () => ({})),
  };
});

jest.mock('../../src/services/user.service', () => {
  const { mockData: data } = jest.requireActual<
    typeof import('../helpers/mockDatabase')
  >('../helpers/mockDatabase');
  return {
    UserService: {
      changeUserRole: jest.fn(async (id: string, role: Role) => {
        const user = data.profiles.get(id);
        if (user) data.profiles.set(id, { ...user, role });
      }),
      getEmployees: jest.fn(async (companyId: string) =>
        Array.from(data.profiles.values()).filter(
          (p) => p.company_id === companyId,
        ),
      ),
    },
  };
});

jest.mock('../../src/services/auth.service', () => {
  const { mockData: data } = jest.requireActual<
    typeof import('../helpers/mockDatabase')
  >('../helpers/mockDatabase');
  return {
    AuthService: {
      getProfile: jest.fn(async (id: string) => data.profiles.get(id)),
      getAssignableUsers: jest.fn(async () => []),
    },
  };
});

import rosterRoutes from '../../src/routes/roster.routes';
import userRoutes from '../../src/routes/user.routes';
import authRoutes from '../../src/routes/auth.routes';

const app = express();
app.use(express.json());
app.use('/rosters', rosterRoutes);
app.use('/user', userRoutes);
app.use('/auth', authRoutes);

const OTHER = 'other-company-999';

describe('ids from another company', () => {
  let admin: Employee;
  let outsider: Employee;

  beforeEach(() => {
    resetMockData();
    admin = createTestUser({ role: Role.Admin });
    outsider = createTestUser({
      company_id: OTHER,
      role: Role.Employee,
      first_name: 'Outside',
    });
  });

  describe('rosters', () => {
    it('does not read a roster by id', async () => {
      const foreign = createTestRoster({ company_id: OTHER });

      const response = await request(app)
        .get('/rosters/my-roster-from-id')
        .query({ id: foreign.id })
        .set(authHeaders(admin.id));

      expect(response.status).toBe(404);
      expect(JSON.stringify(response.body)).not.toContain(OTHER);
    });

    it('does not delete a roster by id', async () => {
      const foreign = createTestRoster({ company_id: OTHER });

      const response = await request(app)
        .delete('/rosters/my-roster')
        .query({ id: foreign.id })
        .set(authHeaders(admin.id));

      expect(response.status).toBe(404);
      expect(mockData.rosters.has(foreign.id)).toBe(true);
    });

    it('ignores a companyId in the query and lists only its own', async () => {
      createTestRoster({ company_id: OTHER });
      const own = createTestRoster();

      const response = await request(app)
        .get('/rosters/my-roster')
        .query({ date: '2025-11-01', companyId: OTHER })
        .set(authHeaders(admin.id));

      expect(response.status).toBe(200);
      const ids = (response.body.data as { id: string }[]).map((r) => r.id);
      expect(ids).toEqual([own.id]);
    });
  });

  describe('roles', () => {
    it("does not change another company's user's role", async () => {
      const response = await request(app)
        .patch(`/user/${outsider.id}/change-role`)
        .send({ role: Role.Admin })
        .set(authHeaders(admin.id));

      expect(response.status).toBe(404);
      expect(mockData.profiles.get(outsider.id)?.role).toBe(Role.Employee);
    });

    it('refuses a role the app does not know', async () => {
      const colleague = createTestUser();

      const response = await request(app)
        .patch(`/user/${colleague.id}/change-role`)
        .send({ role: 'owner' })
        .set(authHeaders(admin.id));

      expect(response.status).toBe(400);
      expect(mockData.profiles.get(colleague.id)?.role).toBe(Role.Employee);
    });

    it('lists only its own company, whatever the query says', async () => {
      const response = await request(app)
        .get('/user/get-employees')
        .query({ companyId: OTHER, userId: outsider.id })
        .set(authHeaders(admin.id));

      expect(response.status).toBe(200);
      expect(JSON.stringify(response.body)).not.toContain(OTHER);
    });
  });

  describe('profiles', () => {
    it("does not read another company's profile", async () => {
      const response = await request(app)
        .get(`/auth/profile/${outsider.id}`)
        .set(authHeaders(admin.id));

      expect(response.status).toBe(404);
      expect(JSON.stringify(response.body)).not.toContain('Outside');
    });

    it("reads a colleague's profile", async () => {
      const colleague = createTestUser({ first_name: 'Colleague' });

      const response = await request(app)
        .get(`/auth/profile/${colleague.id}`)
        .set(authHeaders(admin.id));

      expect(response.status).toBe(200);
      expect(response.body.first_name).toBe('Colleague');
    });

    it('always reads its own profile', async () => {
      const response = await request(app)
        .get('/auth/profile')
        .set(authHeaders(admin.id));

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(admin.id);
    });
  });
});
