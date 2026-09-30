/**
 * The document routes through the real HR router (#86): the raw file body,
 * the download headers, and the tenant check. Auth and the database are
 * faked; files go to a real local storage folder in the temp directory.
 */
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express';
import request from 'supertest';
import { Role, type Employee } from '../../../shared/types/user.types';

const KIM = '22222222-2222-4222-8222-222222222222';
const person = (id: string, company_id: string, role: Role): Employee => ({
  id,
  company_id,
  role,
  first_name: 'Test',
  last_name: 'Person',
  employment_type: 'casual',
  created_at: '2026-09-01T00:00:00.000Z',
});
const people: Record<string, Employee> = {
  kim: person(KIM, 'co-1', Role.Employee),
  other: person('55555555-5555-4555-8555-555555555555', 'co-2', Role.Manager),
};

jest.mock('../../src/middleware/unified-auth.middleware', () => ({
  requireApiAuth: (
    req: Request & { user?: Employee },
    res: Response,
    next: NextFunction,
  ) => {
    const who = people[String(req.headers['x-test-user'])];
    if (!who) return res.status(401).json({ error: 'Unauthorized' });
    req.user = who;
    return next();
  },
}));
jest.mock('../../src/middleware/subscription.middleware', () => ({
  requireActiveSubscription: (
    _req: Request,
    _res: Response,
    next: NextFunction,
  ) => next(),
}));
jest.mock('../../src/middleware/plan.middleware', () => ({
  requirePlan: () => (_req: Request, _res: Response, next: NextFunction) =>
    next(),
}));

const docs: Record<string, unknown>[] = [];
jest.mock('../../src/utils/database', () => ({
  pool: {
    query: async (sql: string, params: unknown[]) => {
      if (sql.startsWith('SELECT 1 FROM profiles')) {
        return { rows: params[0] === KIM && params[1] === 'co-1' ? [{}] : [] };
      }
      if (sql.includes('INSERT INTO employee_documents')) {
        const [
          id,
          profile_id,
          company_id,
          type,
          storage_path,
          file_name,
          content_type,
          size_bytes,
        ] = params;
        const row = {
          id,
          profile_id,
          company_id,
          type,
          storage_path,
          file_name,
          content_type,
          size_bytes,
        };
        docs.push(row);
        return { rows: [row] };
      }
      if (sql.startsWith('SELECT * FROM employee_documents')) {
        return {
          rows: docs.filter(
            (d) => d.id === params[0] && d.company_id === params[1],
          ),
        };
      }
      return { rows: [] };
    },
  },
}));

import hrRoutes from '../../src/routes/hr.routes';
import { errorHandler } from '../../src/middleware/error.middleware';
import {
  LocalStorageAdapter,
  Storage,
} from '../../src/services/storage.service';

const root = mkdtempSync(path.join(tmpdir(), 'ms-docs-'));
Storage.setAdapter(new LocalStorageAdapter(root));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const app = express();
app.use(express.json());
app.use('/api/hr', hrRoutes);
app.use(errorHandler);

const PDF = Buffer.from('%PDF-1.7\nfictional contract for Kim Ellis');

describe('document routes (#86)', () => {
  let id = '';

  it('stores the request body as the file', async () => {
    const res = await request(app)
      .post(
        `/api/hr/profiles/${KIM}/documents?type=contract&name=Kim%20contract.pdf`,
      )
      .set('x-test-user', 'kim')
      .set('Content-Type', 'application/pdf')
      .send(PDF);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      type: 'contract',
      file_name: 'Kim contract.pdf',
      content_type: 'application/pdf',
      size_bytes: PDF.length,
    });
    id = res.body.data.id;
  });

  it('downloads it as an attachment with the stored type', async () => {
    const res = await request(app)
      .get(`/api/hr/documents/${id}`)
      .set('x-test-user', 'kim')
      .buffer(true)
      .parse((r, cb) => {
        const chunks: Buffer[] = [];
        r.on('data', (c: Buffer) => chunks.push(c));
        r.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.headers['content-disposition']).toMatch(
      /^attachment; filename="Kim contract.pdf"/,
    );
    expect(res.headers['cache-control']).toBe('private, no-store');
    expect(Buffer.compare(res.body as Buffer, PDF)).toBe(0);
  });

  it('is not found for another company, and refuses a disguised file', async () => {
    const other = await request(app)
      .get(`/api/hr/documents/${id}`)
      .set('x-test-user', 'other');
    expect(other.status).toBe(404);
    const html = await request(app)
      .post(`/api/hr/profiles/${KIM}/documents?type=id&name=x.pdf`)
      .set('x-test-user', 'kim')
      .set('Content-Type', 'application/pdf')
      .send(Buffer.from('<html><script>alert(1)</script>'));
    expect(html.status).toBe(400);
  });

  it('deletes it', async () => {
    const del = await request(app)
      .delete(`/api/hr/documents/${id}`)
      .set('x-test-user', 'kim');
    expect(del.status).toBe(204);
  });
});
