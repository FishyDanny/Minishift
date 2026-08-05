import { useEffect, useState } from 'react';
import { Box, Stack, Button, Select, MenuItem, TextField } from '@mui/material';
import type { ButtonProps } from '@mui/material';
import { Shift } from '@shared/types/shift.types';
import { offerTrade } from '../../api/ShiftTrading.api';
import { colors } from '../../theme/colors';
import { Modal, Field, Callout, Badge, ShiftChip, Icon } from '../ui';

// --- formatting helpers (mockup fidelity: "Tue 7 Jul", "16:00–21:00") ----

const hhmm = (d: Date): string =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

const toDate = (d: Date | string): Date =>
  typeof d === 'string' ? new Date(d) : d;

export const dayLabel = (d: Date | string): string => {
  const date = toDate(d);
  const wd = date.toLocaleDateString('en-AU', { weekday: 'short' });
  const dd = date.getDate();
  const mo = date.toLocaleDateString('en-AU', { month: 'short' });
  return `${wd} ${dd} ${mo}`;
};

export const timeRange = (s: Date | string, e: Date | string): string =>
  `${hhmm(toDate(s))}–${hhmm(toDate(e))}`;

export const timeOfDay = (s: Date | string): string => {
  const h = toDate(s).getHours();
  if (h < 11) return 'Open';
  if (h < 15) return 'Mid';
  return 'Close';
};

export const fullName = (p?: {
  first_name: string;
  last_name: string;
}): string => (p ? `${p.first_name} ${p.last_name}` : 'Unknown');

interface ApiErrorShape {
  response?: {
    data?: { error?: string; message?: string; warnings?: string[] };
  };
  message?: string;
}

interface OfferTradeModalProps {
  open: boolean;
  onClose: () => void;
  /** The team-posted shift the user wants to claim. */
  target: Shift | null;
  /** The current user's own shifts, to offer in exchange. */
  myShifts: Shift[];
  employeeId: string;
  onDone: (_message: string) => void;
}

type BtnTone = 'primary' | 'ghost';

function Btn({
  tone = 'primary',
  sx,
  ...rest
}: BtnTone extends never ? never : ButtonProps & { tone?: BtnTone }) {
  const tones: Record<BtnTone, Record<string, unknown>> = {
    primary: {
      bgcolor: colors.primary,
      color: '#fff',
      '&:hover': { bgcolor: colors.primaryHover },
    },
    ghost: {
      bgcolor: 'transparent',
      color: colors.secondary,
      border: `1px solid ${colors.border}`,
      '&:hover': { bgcolor: colors.surface2 },
    },
  };
  return (
    <Button
      sx={{
        borderRadius: colors.radii.sm,
        textTransform: 'none',
        fontWeight: 600,
        fontSize: 13,
        boxShadow: 'none',
        px: '14px',
        py: '7px',
        ...tones[tone],
        ...sx,
      }}
      {...rest}
    />
  );
}

export default function OfferTradeModal({
  open,
  onClose,
  target,
  myShifts,
  employeeId,
  onDone,
}: OfferTradeModalProps) {
  const [selected, setSelected] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelected('');
      setNotes('');
      setError(null);
      setSubmitting(false);
    }
  }, [open]);

  const submit = async () => {
    if (!target || !selected) return;
    setSubmitting(true);
    setError(null);
    try {
      await offerTrade(employeeId, target.id, selected, notes);
      onDone('Trade offer submitted successfully.');
      onClose();
    } catch (e: unknown) {
      const err = e as ApiErrorShape;
      const warnings = err?.response?.data?.warnings;
      if (warnings && warnings.length) {
        setError(`Trade blocked due to compliance:\n${warnings.join('\n')}`);
      } else {
        setError(
          err?.response?.data?.message ??
            err?.response?.data?.error ??
            'Failed to submit trade offer.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!target) return null;

  const targetName = fullName(target.employee);
  const targetRole = target.role_tag;
  const chipText = `${dayLabel(target.time_start)} · ${timeRange(target.time_start, target.time_end)} ${timeOfDay(target.time_start)}`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Make an offer"
      foot={
        <>
          <Btn tone="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn
            tone="primary"
            onClick={submit}
            disabled={submitting || !selected}
          >
            {submitting ? 'Submitting…' : 'Submit offer'}
          </Btn>
        </>
      }
    >
      <Stack spacing={2} sx={{ pt: 1 }}>
        <Callout tone="info">
          <Stack direction="row" spacing={1} alignItems="flex-start">
            <Icon
              name="repeat"
              size={18}
              sx={{ color: colors.info, mt: '2px' }}
            />
            <Box>
              You&apos;re offering one of your shifts in exchange for{' '}
              <b>
                {chipText} · {targetRole}
              </b>{' '}
              (posted by {targetName}).
            </Box>
          </Stack>
        </Callout>

        <Field label="Their shift">
          <Stack direction="row" spacing={1} alignItems="center">
            <ShiftChip state="assigned">{chipText}</ShiftChip>
            <Badge tone="outline">{targetRole}</Badge>
          </Stack>
        </Field>

        <Field
          label="Offer one of your shifts in exchange"
          hint="Only shifts the manager has marked as tradeable appear here."
        >
          <Select
            value={selected}
            onChange={(e) => setSelected(e.target.value as string)}
            fullWidth
            size="small"
            displayEmpty
            sx={{ fontSize: 13 }}
          >
            <MenuItem value="">
              <em>Pick one of your shifts…</em>
            </MenuItem>
            {myShifts.map((s) => (
              <MenuItem key={s.id} value={s.id}>
                {dayLabel(s.time_start)} · {timeRange(s.time_start, s.time_end)}{' '}
                {timeOfDay(s.time_start)} · {s.role_tag}
              </MenuItem>
            ))}
          </Select>
        </Field>

        <Field
          label={`Optional note to ${target.employee?.first_name ?? 'them'}`}
        >
          <TextField
            multiline
            rows={3}
            fullWidth
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Happy to cover Saturday, hope the family event goes well!"
            sx={{ fontSize: 13 }}
          />
        </Field>

        {error && (
          <Box
            sx={{
              fontSize: 12.5,
              color: colors.error,
              whiteSpace: 'pre-line',
              bgcolor: colors.errorSoft,
              border: `1px solid ${colors.error}`,
              borderRadius: colors.radii.sm,
              px: 1.5,
              py: 1,
            }}
          >
            {error}
          </Box>
        )}
      </Stack>
    </Modal>
  );
}
