-- ============================================================
-- 014_document_files.sql - real files behind employee documents
-- (#86). Idempotent.
--
-- employee_documents.storage_path used to be any string a client
-- sent. It is now a key the server made when it stored the file
-- (services/storage.service.ts), and these columns describe the file
-- so it can be listed and served back without reading it first.
-- Rows from before this migration keep their path and have no file.
-- ============================================================

ALTER TABLE employee_documents ADD COLUMN IF NOT EXISTS file_name TEXT;
ALTER TABLE employee_documents ADD COLUMN IF NOT EXISTS content_type TEXT;
ALTER TABLE employee_documents ADD COLUMN IF NOT EXISTS size_bytes INTEGER;
ALTER TABLE employee_documents ADD COLUMN IF NOT EXISTS uploaded_by UUID
  REFERENCES profiles(id) ON DELETE SET NULL;
