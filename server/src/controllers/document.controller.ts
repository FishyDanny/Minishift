import { Response } from 'express';
import { AuthRequest } from '../types/auth-request';
import { DocumentService, type Actor } from '../services/document.service';
import { unauthorised } from '../utils/errors';
import type { Role } from '../../../shared/types/user.types';

const actorOf = (req: AuthRequest): Actor => {
  const u = req.user;
  if (!u?.id || !u.company_id) throw unauthorised();
  return { id: u.id, companyId: u.company_id, role: u.role as Role };
};

/** The body is the file itself; ?type= and ?name= describe it (#86). */
export async function uploadDocument(req: AuthRequest, res: Response) {
  const doc = await DocumentService.upload(actorOf(req), req.params.id, {
    type: req.query.type,
    name: req.query.name,
    contentType: req.headers['content-type'],
    body: req.body,
  });
  return res.status(201).json({ success: true, data: doc });
}

export async function downloadDocument(req: AuthRequest, res: Response) {
  const { doc, body, contentType } = await DocumentService.download(
    actorOf(req),
    req.params.documentId,
  );
  const name = doc.file_name ?? 'document';
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Length', String(body.length));
  // Always a download, never rendered inline on our origin.
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${name.replace(/[^\x20-\x7e]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(name)}`,
  );
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.send(body);
}

export async function deleteDocument(req: AuthRequest, res: Response) {
  await DocumentService.remove(actorOf(req), req.params.documentId);
  return res.status(204).end();
}
