import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { authHeaders } from '../helpers/testUtils';
import { mockData, resetMockData } from '../helpers/mockDatabase';
import {
  createTestUser,
  createTestShift,
  createTemplatePublished,
  createTemplateArchived,
  createTemplateRoster,
  createLeaderTemplateShift,
} from '../helpers/factories';
import { Role, Employee } from '../../../shared/types/user.types';
import { enumStatus, Template } from '../../../shared/types/template.types';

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
      const role = (req as any).user.role;

      if (!role || !allowed.includes(role)) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      next();
    };
  },
}));

// NOW import routes after mocking
import templateRoutes from '../../src/routes/templates.routes';

// Create test app
const app = express();
app.use(express.json());
app.use('/templates', templateRoutes);

describe('Template route integration test', () => {
  let managerUser: Employee;
  let testUser: Employee;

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

  describe('GET /templates/get-from-status', () => {
    it('Getting drafts from status as manager', async () => {
      const response = await request(app)
        .get('/templates/get-from-status')
        .query({
          company_id: 'test-company-123',
          status: enumStatus.Draft,
          created_by: 'manager-user-456',
        })
        .set(authHeaders(managerUser.id));

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
    });

    it('Getting drafts from status as employee', async () => {
      const response = await request(app)
        .get('/templates/get-from-status')
        .query({
          companyId: 'test-company-123',
          status: enumStatus.Draft,
          created_by: 'manager-user-456',
        })
        .set(authHeaders(testUser.id));

      expect(response.status).toBe(403);
      expect(response.body.error).toContain('Forbidden');
    });
  });

  describe('POST /templates/make-template', () => {
    it('Posting 2 published templates and then getting published template as status', async () => {
      const publishedTemplateOne = createTemplatePublished();
      const publishedTemplateTwo = createTemplatePublished();

      const response = await request(app)
        .get('/templates/get-from-status')
        .query({
          companyId: managerUser.company_id,
          status: enumStatus.Published,
          created_by: managerUser.id,
        })
        .set(authHeaders(managerUser.id));
      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([
        publishedTemplateOne,
        publishedTemplateTwo,
      ]);
    });

    it('Posting 2 archived templates and then getting draft templates and then getting archived template as status', async () => {
      const archivedTemplateOne = createTemplateArchived();
      const archivedTemplateTwo = createTemplateArchived();

      const wrongResponse = await request(app)
        .get('/templates/get-from-status')
        .query({
          companyId: managerUser.company_id,
          status: enumStatus.Draft,
          created_by: managerUser.id,
        })
        .set(authHeaders(managerUser.id));
      expect(wrongResponse.status).toBe(200);
      expect(wrongResponse.body.data).toEqual([]);

      const response = await request(app)
        .get('/templates/get-from-status')
        .query({
          companyId: managerUser.company_id,
          status: enumStatus.Archived,
          created_by: managerUser.id,
        })
        .set(authHeaders(managerUser.id));
      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([
        archivedTemplateOne,
        archivedTemplateTwo,
      ]);
    });

    it('Creating a full template - consisting of shifts and rosters - then getting it using its id', async () => {
      const archivedTemplateOne = createTemplateArchived();
      const templateRoster = createTemplateRoster();
      const templateShift = createLeaderTemplateShift();
      const id = templateRoster.id;

      const patchRosterResponse = await request(app)
        .patch('/templates/patch-roster')
        .send({ id, templateId: archivedTemplateOne.id })
        .set(authHeaders(managerUser.id));
      expect(patchRosterResponse.status).toBe(200);

      const patchShiftResponse = await request(app)
        .patch('/templates/patch-shift')
        .send({ id: templateShift.id, rosterId: templateRoster.id })
        .set(authHeaders(managerUser.id));
      expect(patchShiftResponse.status).toBe(200);

      const getTemplate = await request(app)
        .get('/templates/get-template')
        .query({ id: archivedTemplateOne.id })
        .set(authHeaders(managerUser.id));
      expect(getTemplate.status).toBe(200);
      expect(getTemplate.body.data[0].rosters).toEqual([id]);

      const getRoster = await request(app)
        .get('/templates/get-roster')
        .query({ id })
        .set(authHeaders(managerUser.id));
      expect(getRoster.status).toBe(200);
      expect(getRoster.body.data[0].shifts).toEqual([templateShift.id]);
    });
  });

  describe('PATCH /templates/archived', () => {
    it('Archiving a published template', async () => {
      const publishedTemplateOne = createTemplatePublished();

      const patchRosterResponse = await request(app)
        .patch('/templates/archive')
        .send({ id: publishedTemplateOne.id, role: enumStatus.Archived })
        .set(authHeaders(managerUser.id));
      expect(patchRosterResponse.status).toBe(200);

      const getTemplate = await request(app)
        .get('/templates/get-template')
        .query({ id: publishedTemplateOne.id })
        .set(authHeaders(managerUser.id));
      expect(getTemplate.status).toBe(200);
      expect(getTemplate.body.data[0].template_status).toEqual(
        enumStatus.Archived,
      );
    });
  });

  describe('DELETE /templates', () => {
    let archivedTemplateOne: any;
    let templateRoster: any;
    let templateShift: any;
    let id: number;
    let patchRosterResponse: any;
    let patchShiftResponse: any;

    beforeEach(async () => {
      archivedTemplateOne = createTemplateArchived();
      templateRoster = createTemplateRoster();
      templateShift = createLeaderTemplateShift();
      id = templateRoster.id;
      patchRosterResponse = await request(app)
        .patch('/templates/patch-roster')
        .send({ id, templateId: archivedTemplateOne.id })
        .set(authHeaders(managerUser.id));
      patchShiftResponse = await request(app)
        .patch('/templates/patch-shift')
        .send({ id: templateShift.id, rosterId: templateRoster.id })
        .set(authHeaders(managerUser.id));
    });

    it('Creating a full template - consisting of shifts and rosters - then deleting it all', async () => {
      const deleteShift = await request(app)
        .delete('/templates/delete-shifts')
        .query({ id: templateShift.id, rosterId: id })
        .set(authHeaders(managerUser.id));
      expect(deleteShift.status).toBe(200);

      const getShift = await request(app)
        .get('/templates/get-shift')
        .query({ id: templateShift.id })
        .set(authHeaders(managerUser.id));
      expect(getShift.status).toBe(200);
      expect(getShift.body.data).toEqual([]);

      const getRosterInitial = await request(app)
        .get('/templates/get-roster')
        .query({ id })
        .set(authHeaders(managerUser.id));
      expect(getRosterInitial.status).toBe(200);

      const deleteRoster = await request(app)
        .delete('/templates/delete-roster')
        .query({ id, templateId: archivedTemplateOne.id })
        .set(authHeaders(managerUser.id));
      expect(deleteRoster.status).toBe(200);

      const getRoster = await request(app)
        .get('/templates/get-roster')
        .query({ id })
        .set(authHeaders(managerUser.id));
      expect(getRoster.status).toBe(200);
      expect(getRoster.body.data).toEqual([]);

      const deleteTemplate = await request(app)
        .delete('/templates/delete-template')
        .query({ id: archivedTemplateOne.id })
        .set(authHeaders(managerUser.id));
      expect(deleteTemplate.status).toBe(200);

      const getTemplate = await request(app)
        .get('/templates/get-template')
        .query({ id: archivedTemplateOne.id })
        .set(authHeaders(managerUser.id));
      expect(getTemplate.status).toBe(200);
      expect(getTemplate.body.data).toEqual([]);
    });
  });
});
