const mockQuery = jest.fn();
jest.mock('../../../src/utils/database', () => ({
  pool: { query: (...a: unknown[]) => mockQuery(...a) },
}));

import {
  DocumentService,
  cleanFileName,
  documentKey,
  looksLike,
  type Actor,
} from '../../../src/services/document.service';
import {
  Storage,
  type StorageAdapter,
} from '../../../src/services/storage.service';
import { Role } from '../../../../shared/types/user.types';

const CO = 'co-1';
const KIM = '22222222-2222-4222-8222-222222222222';
const SAM = '33333333-3333-4333-8333-333333333333';

const kim: Actor = { id: KIM, companyId: CO, role: Role.Employee };
const manager: Actor = { id: 'mgr', companyId: CO, role: Role.Manager };
const PDF = Buffer.from('%PDF-1.7\nfictional right-to-work letter');

const files = new Map<string, Buffer>();
const fakeStore: StorageAdapter = {
  driver: 'local',
  putObject: jest.fn(async (key: string, body: Buffer) => {
    files.set(key, body);
  }),
  getObject: jest.fn(async (key: string) => {
    const body = files.get(key);
    return body ? { body, contentType: 'application/pdf' } : null;
  }),
  deleteObject: jest.fn(async (key: string) => {
    files.delete(key);
  }),
  presignUpload: jest.fn(async () => null),
};
Storage.setAdapter(fakeStore);

/** A tiny fake of the three queries the service makes. */
const rows: Record<string, unknown>[] = [];
beforeEach(() => {
  rows.length = 0;
  files.clear();
  jest.clearAllMocks();
  mockQuery.mockImplementation(async (sql: string, params: unknown[]) => {
    if (sql.startsWith('SELECT 1 FROM profiles')) {
      return {
        rows:
          [KIM, SAM].includes(params[0] as string) && params[1] === CO
            ? [{}]
            : [],
      };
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
      rows.push(row);
      return { rows: [row] };
    }
    if (sql.startsWith('SELECT * FROM employee_documents')) {
      return {
        rows: rows.filter(
          (r) => r.id === params[0] && r.company_id === params[1],
        ),
      };
    }
    if (sql.startsWith('DELETE FROM employee_documents')) {
      const i = rows.findIndex((r) => r.id === params[0]);
      if (i >= 0) rows.splice(i, 1);
      return { rows: [] };
    }
    throw new Error(`unexpected: ${sql}`);
  });
});

const upload = (
  actor: Actor,
  profileId: string,
  over: Record<string, unknown> = {},
) =>
  DocumentService.upload(actor, profileId, {
    type: 'id',
    name: 'C:\\Users\\kim\\passport scan.pdf',
    contentType: 'application/pdf',
    body: PDF,
    ...over,
  });

describe('DocumentService (#86)', () => {
  it('stores the file under a key made from ids, never the file name', async () => {
    const doc = await upload(kim, KIM);
    expect(doc.storage_path).toMatch(
      new RegExp(
        `^companies/${CO}/profiles/${KIM}/documents/[0-9a-f-]{36}\\.pdf$`,
      ),
    );
    expect(doc.file_name).toBe('passport scan.pdf');
    expect(doc.size_bytes).toBe(PDF.length);
    expect(files.get(doc.storage_path as string)).toEqual(PDF);
  });

  it('lets a manager upload for staff, but not staff for each other', async () => {
    await expect(upload(manager, SAM)).resolves.toBeTruthy();
    await expect(upload(kim, SAM)).rejects.toMatchObject({ statusCode: 403 });
  });

  it('404s a person in another company', async () => {
    await expect(
      upload({ ...manager, companyId: 'co-2' }, KIM),
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(fakeStore.putObject).not.toHaveBeenCalled();
  });

  it('refuses the wrong type, a disguised file, an empty file and a huge one', async () => {
    await expect(
      upload(kim, KIM, { contentType: 'text/html' }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      upload(kim, KIM, { body: Buffer.from('<script>') }),
    ).rejects.toThrow(/not the type/);
    await expect(upload(kim, KIM, { body: Buffer.alloc(0) })).rejects.toThrow(
      /empty/,
    );
    const big = Buffer.concat([PDF, Buffer.alloc(10 * 1024 * 1024)]);
    await expect(upload(kim, KIM, { body: big })).rejects.toThrow(/10 MB/);
    await expect(upload(kim, KIM, { type: 'selfie' })).rejects.toThrow(
      /kind of document/,
    );
  });

  it('gives the file back to its owner and managers, and hides it from everyone else', async () => {
    const doc = await upload(kim, KIM);
    const mine = await DocumentService.download(kim, doc.id);
    expect(mine.body).toEqual(PDF);
    await expect(
      DocumentService.download(manager, doc.id),
    ).resolves.toBeTruthy();
    const sam: Actor = { id: SAM, companyId: CO, role: Role.Employee };
    await expect(DocumentService.download(sam, doc.id)).rejects.toMatchObject({
      statusCode: 404,
    });
    await expect(
      DocumentService.download({ ...manager, companyId: 'co-2' }, doc.id),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('removes the row and the file', async () => {
    const doc = await upload(kim, KIM);
    await DocumentService.remove(kim, doc.id);
    expect(rows).toHaveLength(0);
    expect(files.size).toBe(0);
  });

  it('deletes the stored file if the row cannot be written', async () => {
    mockQuery.mockImplementation(async (sql: string) => {
      if (sql.startsWith('SELECT 1 FROM profiles')) return { rows: [{}] };
      throw new Error('db down');
    });
    await expect(upload(kim, KIM)).rejects.toThrow('db down');
    expect(files.size).toBe(0);
  });
});

describe('helpers', () => {
  it('checks magic bytes', () => {
    expect(looksLike('application/pdf', PDF)).toBe(true);
    expect(
      looksLike('image/png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0])),
    ).toBe(true);
    expect(looksLike('image/jpeg', Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      true,
    );
    expect(looksLike('image/jpeg', PDF)).toBe(false);
  });

  it('cleans a display name', () => {
    expect(cleanFileName('../../etc/"passwd"\u0000', 'x')).toBe('passwd');
    expect(cleanFileName(undefined, 'document.pdf')).toBe('document.pdf');
    expect(documentKey('c', 'p', 'd', 'image/png')).toBe(
      'companies/c/profiles/p/documents/d.png',
    );
  });
});
