import { randomUUID } from 'crypto';
import { pool } from '../utils/database';
import { Storage } from './storage.service';
import { badRequest, forbidden, notFound } from '../utils/errors';
import { Role } from '../../../shared/types/user.types';
import {
  DOCUMENT_CONTENT_TYPES,
  DOCUMENT_MAX_BYTES,
  type DocumentContentType,
  type DocumentType,
  type EmployeeDocument,
} from '../../../shared/types/hr.types';

/**
 * Employee documents backed by real files (#86): an ID, a right-to-work
 * document, a contract or a certificate.
 *
 * A person can upload and read their own; managers and the owner can do so
 * for anyone in their company. The company always comes from the session,
 * and a document or person in another company is simply not found. The
 * storage key is made here from ids, never from the file name.
 */

export interface Actor {
  id: string;
  companyId: string;
  role: Role;
}

const DOCUMENT_TYPES: readonly DocumentType[] = [
  'contract',
  'id',
  'cert',
  'other',
];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EXTENSION: Record<DocumentContentType, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
};

const isManager = (a: Actor) =>
  a.role === Role.Manager || a.role === Role.Admin;

/** The server-made key for a document's file. */
export const documentKey = (
  companyId: string,
  profileId: string,
  documentId: string,
  contentType: DocumentContentType,
): string =>
  `companies/${companyId}/profiles/${profileId}/documents/${documentId}.${EXTENSION[contentType]}`;

/**
 * Checks the first bytes really are the declared type, so a script renamed
 * to .pdf is refused rather than stored and served back.
 */
export function looksLike(
  contentType: DocumentContentType,
  body: Buffer,
): boolean {
  const starts = (...bytes: number[]) => bytes.every((b, i) => body[i] === b);
  switch (contentType) {
    case 'application/pdf':
      return starts(0x25, 0x50, 0x44, 0x46); // %PDF
    case 'image/png':
      return starts(0x89, 0x50, 0x4e, 0x47);
    case 'image/jpeg':
      return starts(0xff, 0xd8, 0xff);
    case 'image/webp':
      return (
        starts(0x52, 0x49, 0x46, 0x46) &&
        body.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'image/heic':
      return body.subarray(4, 8).toString('ascii') === 'ftyp';
    default:
      return false;
  }
}

/** A display name: no folders, no control characters, at most 120 characters. */
export function cleanFileName(name: unknown, fallback: string): string {
  if (typeof name !== 'string') return fallback;
  const base = name.split(/[\\/]/).pop() ?? '';
  const cleaned = Array.from(base)
    .filter((ch) => ch.charCodeAt(0) >= 0x20 && ch !== '\u007f' && ch !== '"')
    .join('')
    .trim()
    .slice(0, 120);
  return cleaned || fallback;
}

async function assertProfile(actor: Actor, profileId: string): Promise<void> {
  if (!UUID.test(profileId)) throw notFound('No such person');
  if (actor.id !== profileId && !isManager(actor)) throw forbidden();
  const { rows } = await pool.query(
    'SELECT 1 FROM profiles WHERE id = $1::uuid AND company_id = $2',
    [profileId, actor.companyId],
  );
  if (rows.length === 0) throw notFound('No such person');
}

export class DocumentService {
  static async upload(
    actor: Actor,
    profileId: string,
    input: {
      type: unknown;
      name: unknown;
      contentType: unknown;
      body: unknown;
    },
  ): Promise<EmployeeDocument> {
    await assertProfile(actor, profileId);

    const type = input.type as DocumentType;
    if (!DOCUMENT_TYPES.includes(type)) {
      throw badRequest('Choose what kind of document this is.');
    }
    const contentType = String(input.contentType ?? '')
      .split(';')[0]
      .trim()
      .toLowerCase() as DocumentContentType;
    if (!DOCUMENT_CONTENT_TYPES.includes(contentType)) {
      throw badRequest('Upload a PDF or a photo (JPEG, PNG, WebP or HEIC).');
    }
    // The body comes straight from the request, so pin it to a Buffer once
    // and size it in bytes from here on. A query-string or JSON value could
    // be an array or a string, whose .length is not a byte count (CodeQL
    // js/type-confusion-through-parameter-tampering).
    const body: Buffer | null = Buffer.isBuffer(input.body) ? input.body : null;
    if (!body || body.byteLength === 0) {
      throw badRequest('The file was empty.');
    }
    if (body.byteLength > DOCUMENT_MAX_BYTES) {
      throw badRequest('That file is over 10 MB.');
    }
    if (!looksLike(contentType, body)) {
      throw badRequest('That file is not the type it says it is.');
    }

    const id = randomUUID();
    const key = documentKey(actor.companyId, profileId, id, contentType);
    const fileName = cleanFileName(
      input.name,
      `document.${EXTENSION[contentType]}`,
    );

    await Storage.get().putObject(key, body, contentType);
    try {
      const { rows } = await pool.query<EmployeeDocument>(
        `INSERT INTO employee_documents
           (id, profile_id, company_id, type, storage_path, file_name,
            content_type, size_bytes, uploaded_by)
         VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8, $9::uuid)
         RETURNING *`,
        [
          id,
          profileId,
          actor.companyId,
          type,
          key,
          fileName,
          contentType,
          body.byteLength,
          actor.id,
        ],
      );
      return rows[0];
    } catch (err) {
      // No row, no file: do not leave an orphan in the bucket.
      await Storage.get()
        .deleteObject(key)
        .catch(() => undefined);
      throw err;
    }
  }

  /** A document row this person may see, or 404. */
  private static async row(
    actor: Actor,
    documentId: string,
  ): Promise<EmployeeDocument> {
    if (!UUID.test(documentId)) throw notFound('No such document');
    const { rows } = await pool.query<EmployeeDocument>(
      'SELECT * FROM employee_documents WHERE id = $1::uuid AND company_id = $2',
      [documentId, actor.companyId],
    );
    const doc = rows[0];
    if (!doc || (doc.profile_id !== actor.id && !isManager(actor))) {
      throw notFound('No such document');
    }
    return doc;
  }

  /** The file behind a document, for its owner or a manager in the company. */
  static async download(
    actor: Actor,
    documentId: string,
  ): Promise<{ doc: EmployeeDocument; body: Buffer; contentType: string }> {
    const doc = await DocumentService.row(actor, documentId);
    if (!doc.storage_path || !doc.content_type) {
      throw notFound(
        'This document was recorded before uploads existed and has no file.',
      );
    }
    const file = await Storage.get().getObject(doc.storage_path);
    if (!file) throw notFound('The file for this document is missing.');
    return { doc, body: file.body, contentType: doc.content_type };
  }

  /** Remove a document and its file: the person themselves, or a manager. */
  static async remove(actor: Actor, documentId: string): Promise<void> {
    const doc = await DocumentService.row(actor, documentId);
    await pool.query(
      'DELETE FROM employee_documents WHERE id = $1::uuid AND company_id = $2',
      [doc.id, actor.companyId],
    );
    // Only files this service stored; old rows hold a client-typed path.
    if (doc.storage_path && doc.content_type) {
      await Storage.get()
        .deleteObject(doc.storage_path)
        .catch(() => undefined);
    }
  }
}
