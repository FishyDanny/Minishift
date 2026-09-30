import request from 'supertest';
import express, { Request, Response, NextFunction } from 'express';
import { authHeaders } from '../helpers/testUtils';
import { mockData, resetMockData } from '../helpers/mockDatabase';
import {
  createTestUser,
  createTemplatePublished,
  createTemplateArchived,
  createTemplateRoster,
  createLeaderTemplateShift,
} from '../helpers/factories';
import { Role, Employee } from '../../../shared/types/user.types';
import { enumStatus } from '../../../shared/types/template.types';

// Ownership checks answer from the in-memory tables, like every other
// repository here.
jest.mock('../../src/data-access/tenancy.repository', () =>
  jest.requireActual('../helpers/tenancyMock').tenancyMock(),
);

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

// Mock the template repository (backed by in-memory mockData) so the template
// service does not hit the undefined Postgres pool in tests.
jest.mock('../../src/data-access/template.repository', () => {
  const { mockData } = jest.requireActual(
    '../helpers/mockDatabase',
  ) as typeof import('../helpers/mockDatabase');

  return {
    getTemplateFromStatus: jest.fn(
      async (companyId: string, status: string, created_by: string) => {
        return Array.from(mockData.templates.values()).filter(
          (t) =>
            t.company_id === companyId &&
            t.template_status === status &&
            t.created_by === created_by,
        );
      },
    ),

    getPublishFromStatus: jest.fn(async (companyId: string, status: string) => {
      return Array.from(mockData.templates.values()).filter(
        (t) => t.company_id === companyId && t.template_status === status,
      );
    }),

    getRoster: jest.fn(async (id: string) => {
      return Array.from(mockData.template_roster.values()).filter(
        (r) => String(r.id) === String(id),
      );
    }),

    getShift: jest.fn(async (id: string) => {
      return Array.from(mockData.template_shifts.values()).filter(
        (s) => String(s.id) === String(id),
      );
    }),

    getTemplate: jest.fn(async (id: string) => {
      return Array.from(mockData.templates.values()).filter(
        (t) => String(t.id) === String(id),
      );
    }),

    patchRoster: jest.fn(async (id: string, templateId: string) => {
      const template = mockData.templates.get(String(templateId));
      if (!template) throw new Error('Template not found');
      const rosters = template.rosters ? [...template.rosters] : [];
      if (!rosters.includes(id)) rosters.push(id);
      template.rosters = rosters;
      mockData.templates.set(String(templateId), template);
      return [template];
    }),

    patchShift: jest.fn(async (id: string, rosterId: string) => {
      const roster = mockData.template_roster.get(String(rosterId));
      if (!roster) throw new Error('Roster not found');
      const shifts = roster.shifts ? [...roster.shifts] : [];
      if (!shifts.includes(id)) shifts.push(id);
      roster.shifts = shifts;
      mockData.template_roster.set(String(rosterId), roster);
      return [roster];
    }),

    publishDraft: jest.fn(async (id: string, role: string) => {
      const template = mockData.templates.get(String(id));
      if (!template) return [];
      template.template_status = role;
      mockData.templates.set(String(id), template);
      return [template];
    }),

    archiveTemplate: jest.fn(async (id: string, role: string) => {
      const template = mockData.templates.get(String(id));
      if (!template) return [];
      template.template_status = role;
      mockData.templates.set(String(id), template);
      return [template];
    }),

    postShiftTemplate: jest.fn(async () => []),
    postRosterTemplate: jest.fn(async () => []),
    postTemplate: jest.fn(async () => []),

    deleteShift: jest.fn(async (id: string, rosterId: string) => {
      const roster = mockData.template_roster.get(String(rosterId));
      if (roster) {
        roster.shifts = (roster.shifts || []).filter(
          (s) => String(s) !== String(id),
        );
        mockData.template_roster.set(String(rosterId), roster);
      }
      const shiftId = String(id);
      const deleted: unknown[] = [];
      if (mockData.template_shifts.has(shiftId)) {
        deleted.push(mockData.template_shifts.get(shiftId));
        mockData.template_shifts.delete(shiftId);
      }
      return deleted;
    }),

    deleteRoster: jest.fn(async (id: string, templateId: string) => {
      const template = mockData.templates.get(String(templateId));
      if (template) {
        template.rosters = (template.rosters || []).filter(
          (r) => String(r) !== String(id),
        );
        mockData.templates.set(String(templateId), template);
      }
      const rosterId = String(id);
      const deleted: unknown[] = [];
      if (mockData.template_roster.has(rosterId)) {
        deleted.push(mockData.template_roster.get(rosterId));
        mockData.template_roster.delete(rosterId);
      }
      return deleted;
    }),

    deleteTemplate: jest.fn(async (id: string) => {
      const templateId = String(id);
      const deleted: unknown[] = [];
      if (mockData.templates.has(templateId)) {
        deleted.push(mockData.templates.get(templateId));
        mockData.templates.delete(templateId);
      }
      return deleted;
    }),
  };
});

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

    beforeEach(async () => {
      archivedTemplateOne = createTemplateArchived();
      templateRoster = createTemplateRoster();
      templateShift = createLeaderTemplateShift();
      id = templateRoster.id;
      await request(app)
        .patch('/templates/patch-roster')
        .send({ id, templateId: archivedTemplateOne.id })
        .set(authHeaders(managerUser.id));
      await request(app)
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
      // Gone now, and a missing id is a 404 like a foreign one.
      expect(getShift.status).toBe(404);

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
      // Gone now, and a missing id is a 404 like a foreign one.
      expect(getRoster.status).toBe(404);

      const deleteTemplate = await request(app)
        .delete('/templates/delete-template')
        .query({ id: archivedTemplateOne.id })
        .set(authHeaders(managerUser.id));
      expect(deleteTemplate.status).toBe(200);

      const getTemplate = await request(app)
        .get('/templates/get-template')
        .query({ id: archivedTemplateOne.id })
        .set(authHeaders(managerUser.id));
      // Gone now, and a missing id is a 404 like a foreign one.
      expect(getTemplate.status).toBe(404);
    });
  });

  // The template tables had no company check at all; template_roster and
  // template_shifts had no company column until migration 010.
  describe('ids from another company', () => {
    it('does not read or delete a template from another company', async () => {
      const foreign = createTemplatePublished();
      mockData.templates.set(String(foreign.id), {
        ...foreign,
        company_id: 'other-company-999',
      });

      const read = await request(app)
        .get('/templates/get-template')
        .query({ id: foreign.id })
        .set(authHeaders(managerUser.id));
      expect(read.status).toBe(404);

      const remove = await request(app)
        .delete('/templates/delete-template')
        .query({ id: foreign.id })
        .set(authHeaders(managerUser.id));
      expect(remove.status).toBe(404);
      expect(mockData.templates.has(String(foreign.id))).toBe(true);
    });

    it("does not attach a roster to another company's template", async () => {
      const foreign = createTemplatePublished();
      mockData.templates.set(String(foreign.id), {
        ...foreign,
        company_id: 'other-company-999',
      });
      const roster = createTemplateRoster();

      const response = await request(app)
        .patch('/templates/patch-roster')
        .send({ id: roster.id, templateId: foreign.id })
        .set(authHeaders(managerUser.id));

      expect(response.status).toBe(404);
      expect(mockData.templates.get(String(foreign.id))?.rosters).toEqual([]);
    });
  });
});
