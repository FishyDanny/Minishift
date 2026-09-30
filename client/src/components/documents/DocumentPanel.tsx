import { useRef, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  Link,
  MenuItem,
  Select,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { Callout, Field, Icon } from '../ui';
import { colors } from '../../theme/colors';
import {
  deleteDocument,
  documentDownloadUrl,
  uploadDocument,
} from '../../api/hr.api';
import { errorMessageFrom } from '../../utils/errorMessage';
import {
  DOCUMENT_CONTENT_TYPES,
  DOCUMENT_MAX_BYTES,
  type DocumentType,
  type EmployeeDocument,
} from '@shared/types/hr.types';

const TYPE_LABEL: Record<DocumentType, string> = {
  id: 'ID or right to work',
  contract: 'Contract',
  cert: 'Certificate',
  other: 'Other',
};

const sizeLabel = (bytes: number | null): string => {
  if (!bytes) return '';
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

/**
 * A person's documents (#86): upload a PDF or photo, download or remove
 * one. Used on the onboarding portal (your own) and the HR employee profile
 * (managers). The server checks who may see what; this only shows it.
 */
export default function DocumentPanel({
  profileId,
  documents,
  onChanged,
  canDelete = true,
  title = 'Documents',
}: {
  profileId: string;
  documents: EmployeeDocument[];
  onChanged: () => void;
  canDelete?: boolean;
  title?: string;
}) {
  const input = useRef<HTMLInputElement | null>(null);
  const [type, setType] = useState<DocumentType>('id');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (file.size > DOCUMENT_MAX_BYTES) {
      setError('That file is over 10 MB.');
      return;
    }
    setBusy(true);
    try {
      await uploadDocument(profileId, type, file);
      onChanged();
    } catch (e) {
      setError(errorMessageFrom(e, 'Could not upload that file.'));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  const remove = async (doc: EmployeeDocument) => {
    setBusy(true);
    setError(null);
    try {
      await deleteDocument(doc.id);
      onChanged();
    } catch (e) {
      setError(errorMessageFrom(e, 'Could not remove that document.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        {title}
      </Typography>
      {documents.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          No documents uploaded yet.
        </Typography>
      ) : (
        <Stack divider={<Divider />} sx={{ mb: 1.5 }}>
          {documents.map((d) => (
            <Stack
              key={d.id}
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{ py: 0.75, flexWrap: 'wrap', rowGap: 0.5 }}
            >
              <Chip size="small" label={TYPE_LABEL[d.type] ?? d.type} />
              {d.content_type ? (
                <Link href={documentDownloadUrl(d.id)} sx={{ fontSize: 14 }}>
                  {d.file_name ?? 'Download'}
                </Link>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Recorded before uploads existed (no file)
                </Typography>
              )}
              <Typography variant="body2" color="text.secondary">
                {sizeLabel(d.size_bytes)}
              </Typography>
              {canDelete && (
                <Tooltip title="Remove">
                  <IconButton
                    size="small"
                    aria-label={`Remove ${d.file_name ?? 'document'}`}
                    disabled={busy}
                    onClick={() => void remove(d)}
                    sx={{ ml: 'auto' }}
                  >
                    <Icon name="x" size={14} />
                  </IconButton>
                </Tooltip>
              )}
            </Stack>
          ))}
        </Stack>
      )}

      {error && (
        <Callout tone="err" title="Not uploaded" sx={{ mb: 1.5 }}>
          {error}
        </Callout>
      )}

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        alignItems={{ sm: 'flex-end' }}
      >
        <Field label="Kind of document" htmlFor={`doc-type-${profileId}`}>
          <Select
            id={`doc-type-${profileId}`}
            size="small"
            value={type}
            onChange={(e) => setType(e.target.value as DocumentType)}
            inputProps={{ 'aria-label': 'Kind of document' }}
            sx={{ minWidth: 200 }}
          >
            {(Object.keys(TYPE_LABEL) as DocumentType[]).map((t) => (
              <MenuItem key={t} value={t}>
                {TYPE_LABEL[t]}
              </MenuItem>
            ))}
          </Select>
        </Field>
        <Button
          variant="outlined"
          disabled={busy}
          startIcon={<Icon name="upload" size={15} />}
          onClick={() => input.current?.click()}
        >
          {busy ? 'Uploading…' : 'Upload a file'}
        </Button>
        <input
          ref={input}
          type="file"
          hidden
          aria-label="Choose a document to upload"
          accept={DOCUMENT_CONTENT_TYPES.join(',')}
          onChange={(e) => void pick(e.target.files?.[0])}
        />
      </Stack>
      <Typography sx={{ fontSize: 12, color: colors.secondary, mt: 0.75 }}>
        PDF or a photo, up to 10 MB. Only you and your managers can open it.
      </Typography>
    </Box>
  );
}
