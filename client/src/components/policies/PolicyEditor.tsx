import { useRef, useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { colors } from '../../theme/colors';
import { Field, Tabs } from '../ui';
import MarkdownView from '../MarkdownView';
import { applyMarkdownAction, type MarkdownAction } from '../../utils/markdown';
import type { CreatePolicyRequest } from '@shared/types/hr.types';

export interface PolicyEditorValue {
  title: string;
  body: string;
}

const TOOLS: { action: MarkdownAction; label: string; text: string }[] = [
  { action: 'h2', label: 'Heading', text: 'H' },
  { action: 'h3', label: 'Subheading', text: 'h' },
  { action: 'bold', label: 'Bold', text: 'B' },
  { action: 'italic', label: 'Italic', text: 'I' },
  { action: 'ul', label: 'Bulleted list', text: '•' },
  { action: 'ol', label: 'Numbered list', text: '1.' },
  { action: 'link', label: 'Link', text: 'Link' },
];

/**
 * Write or edit a policy (#110, #115): a title, and a Markdown body with a
 * small toolbar and a preview that renders exactly as staff will see it.
 * Deliberately a textarea, not a rich-text editor: nothing to sanitise on the
 * way in, and what is saved is what the author sees.
 */
export default function PolicyEditor({
  initial,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
  titleHint,
}: {
  initial: PolicyEditorValue;
  submitLabel: string;
  busy: boolean;
  onSubmit: (
    _value: Required<Pick<CreatePolicyRequest, 'title' | 'body'>>,
  ) => void;
  onCancel: () => void;
  titleHint?: string;
}) {
  const [title, setTitle] = useState(initial.title);
  const [body, setBody] = useState(initial.body);
  const [tab, setTab] = useState(0);
  const area = useRef<HTMLTextAreaElement | null>(null);

  const apply = (action: MarkdownAction) => {
    const el = area.current;
    const start = el?.selectionStart ?? body.length;
    const end = el?.selectionEnd ?? body.length;
    const next = applyMarkdownAction(body, start, end, action);
    setBody(next.text);
    requestAnimationFrame(() => {
      if (!area.current) return;
      area.current.focus();
      area.current.setSelectionRange(next.selectionStart, next.selectionEnd);
    });
  };

  const ready = title.trim() !== '' && body.trim() !== '';

  return (
    <Stack spacing={2}>
      <Field label="Title" htmlFor="policy-title" hint={titleHint} required>
        <TextField
          id="policy-title"
          size="small"
          fullWidth
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          inputProps={{ maxLength: 200 }}
        />
      </Field>

      <Box>
        <Tabs
          tabs={[{ label: 'Write' }, { label: 'Preview' }]}
          value={tab}
          onChange={setTab}
        />
        {tab === 0 ? (
          <>
            <Stack
              direction="row"
              spacing={0.5}
              role="toolbar"
              aria-label="Formatting"
              sx={{ mb: 1, flexWrap: 'wrap', rowGap: 0.5 }}
            >
              {TOOLS.map((t) => (
                <Tooltip key={t.action} title={t.label}>
                  <IconButton
                    size="small"
                    aria-label={t.label}
                    onClick={() => apply(t.action)}
                    sx={{
                      minWidth: 36,
                      borderRadius: colors.radii.r,
                      border: `1px solid ${colors.border}`,
                      fontSize: 13,
                      fontWeight: t.action === 'bold' ? 700 : 500,
                      fontStyle: t.action === 'italic' ? 'italic' : 'normal',
                      color: colors.heading,
                    }}
                  >
                    {t.text}
                  </IconButton>
                </Tooltip>
              ))}
            </Stack>
            <TextField
              id="policy-body"
              inputRef={area}
              multiline
              minRows={12}
              fullWidth
              value={body}
              onChange={(e) => setBody(e.target.value)}
              inputProps={{
                'aria-label': 'Policy text',
                style: { fontFamily: colors.fontMono, fontSize: 13.5 },
              }}
              placeholder={'## Purpose\n\n1. First clause\n2. Second clause'}
            />
            <Typography
              sx={{ fontSize: 12, color: colors.secondary, mt: 0.75 }}
            >
              Use ## for headings, 1. for numbered clauses, - for bullet points,
              **bold** and [link text](https://...). Web and email links only.
            </Typography>
          </>
        ) : (
          <Box
            sx={{
              border: `1px solid ${colors.border}`,
              borderRadius: colors.radii.md,
              p: 2,
              minHeight: 200,
            }}
          >
            {body.trim() ? (
              <MarkdownView source={body} />
            ) : (
              <Typography sx={{ color: colors.secondary }}>
                Nothing to preview yet.
              </Typography>
            )}
          </Box>
        )}
      </Box>

      <Stack direction="row" spacing={1} justifyContent="flex-end">
        <Button variant="outlined" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button
          variant="contained"
          disabled={busy || !ready}
          onClick={() => onSubmit({ title: title.trim(), body })}
        >
          {busy ? 'Saving…' : submitLabel}
        </Button>
      </Stack>
    </Stack>
  );
}
