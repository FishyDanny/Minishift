import type { SxProps, Theme } from '@mui/material/styles';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  MenuItem,
  Select,
  InputLabel,
  FormControl,
  Box,
  Typography,
} from '@mui/material';
import { colors } from '../../theme/colors';
import { Modal, Field, ShiftChip, Badge } from '../ui';
import Icon from '../ui/Icon';
import {
  getAssignableUsers,
  getBidFromId,
  shiftAssign,
  deleteShift,
} from '../../api/ShiftAssign.api';
import { getUser } from '../../utils/sessionUtils';
import {
  RosterShift,
  AssignableOption,
  buildShiftRange,
  friendlyRole,
  shiftHours,
  shiftSegment,
} from './types';

interface ShiftDetailModalProps {
  open: boolean;
  onClose: () => void;
  shift: RosterShift | null;
  onAssigned: () => void;
  onDeleted: () => void;
  onToast: (t: { tone: 'success' | 'error'; text: string }) => void;
}

export default function ShiftDetailModal({
  open,
  onClose,
  shift,
  onAssigned,
  onDeleted,
  onToast,
}: ShiftDetailModalProps) {
  const navigate = useNavigate();
  const [options, setOptions] = useState<AssignableOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [assignTo, setAssignTo] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !shift) return;
    setAssignTo(shift.assignedId ?? '');
    const user = getUser();
    if (!user) return;
    // Resolved against the local clock, and rolled to the next day for an
    // overnight finish, so this asks about the window the shift really covers.
    const { start, end } = buildShiftRange(
      shift.date,
      shift.startTime,
      shift.endTime,
    );
    let cancelled = false;
    setLoading(true);
    Promise.all([
      getAssignableUsers(shift.role, user.company_id, start, end),
      getBidFromId(shift.shiftId).catch(() => null),
    ])
      .then(([res, bidRes]) => {
        if (cancelled) return;
        const rows = (res.data.data ?? []) as Array<{
          id: string;
          first_name: string;
          last_name: string;
          role: string;
        }>;
        const bidderIds = new Set<string>(
          ((bidRes?.data?.data ?? []) as Array<string | number>).map(String),
        );
        setOptions(
          rows.map((r) => ({
            value: r.id,
            label: `${r.first_name} ${r.last_name}`,
            firstName: r.first_name,
            lastName: r.last_name,
            role: r.role,
            isBidder: bidderIds.has(r.id),
          })),
        );
      })
      .catch(() => {
        if (!cancelled) setOptions([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, shift]);

  if (!shift) return null;

  const isUnassigned = !shift.assignedId;
  const hours = shiftHours(shift.startTime, shift.endTime);
  const segment = shiftSegment(shift.startTime);

  const handleSave = async () => {
    if (!shift) return;
    setSaving(true);
    try {
      if (assignTo) {
        await shiftAssign(String(shift.shiftId), assignTo);
        onToast({ tone: 'success', text: 'Shift assigned successfully!' });
      } else {
        onToast({ tone: 'success', text: 'No changes to save.' });
      }
      onAssigned();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Shift assignment failed';
      onToast({ tone: 'error', text: message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!shift) return;
    try {
      await deleteShift(shift.shiftId, shift.rosterId);
      onToast({ tone: 'success', text: 'Shift deleted.' });
      onDeleted();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Delete failed';
      onToast({ tone: 'error', text: message });
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          Shift detail — {shift.date},{' '}
          <span style={{ fontFamily: colors.fontMono }}>
            {shift.startTime}–{shift.endTime}
          </span>
        </Box>
      }
      foot={
        <>
          <Button onClick={handleDelete} sx={dangerBtn}>
            Delete shift
          </Button>
          <Box sx={{ flex: 1 }} />
          <Button onClick={onClose} sx={btnStyle}>
            Close
          </Button>
          <Button onClick={handleSave} disabled={saving} sx={primaryBtn}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </>
      }
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            flexWrap: 'wrap',
          }}
        >
          <ShiftChip state={isUnassigned ? 'unassigned' : 'assigned'}>
            {isUnassigned ? 'UNASSIGNED' : 'ASSIGNED'}
          </ShiftChip>
          {isUnassigned && <Badge tone="warning">Needs cover</Badge>}
          <Badge tone="outline">
            {segment} · {friendlyRole(shift.role)}
          </Badge>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <Field label="Role">
            <Typography sx={fieldText}>
              {friendlyRole(shift.role)} · Front of house
            </Typography>
          </Field>
          <Field label="Location">
            <Typography sx={fieldText}>
              {shift.location || 'Not set'}
            </Typography>
          </Field>
          <Field label="Time">
            <Typography sx={fieldText}>
              <Box component="span" sx={{ fontFamily: colors.fontMono }}>
                {shift.startTime}–{shift.endTime}
              </Box>{' '}
              ({hours.toFixed(1)}h, 30 min break)
            </Typography>
          </Field>
          <Field label="Posted by">
            <Typography sx={fieldText}>
              {shift.creatorId || '—'} · Owner
            </Typography>
          </Field>
        </Box>

        <Field label="Reassign to">
          <FormControl fullWidth size="small">
            <InputLabel id="shift-reassign-label">Reassign to</InputLabel>
            <Select
              labelId="shift-reassign-label"
              label="Reassign to"
              value={assignTo}
              disabled={loading}
              onChange={(e) => setAssignTo(e.target.value as string)}
            >
              <MenuItem value="">
                <em>Leave unassigned</em>
              </MenuItem>
              {options.map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <span>{o.label}</span>
                    {o.isBidder && (
                      <Badge tone="primary" size="small">
                        bid placed
                      </Badge>
                    )}
                  </Box>
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Field>

        <Field label="Eligible staff">
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {options.length === 0 && (
              <Typography sx={{ color: colors.secondary, fontSize: 12 }}>
                {loading ? 'Loading…' : 'No eligible staff for this slot.'}
              </Typography>
            )}
            {options.map((o) => (
              <Badge key={o.value} tone="outline" size="small">
                {o.label}
              </Badge>
            ))}
          </Box>
        </Field>

        <Box sx={{ borderTop: `1px solid ${colors.border}`, my: 1 }} />

        <Typography
          sx={{ fontSize: 13.5, fontWeight: 600, color: colors.heading, mb: 1 }}
        >
          Open this shift for…
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            onClick={() => navigate('/shift-trading')}
            sx={btnStyle}
            startIcon={<Icon name="repeat" size={16} />}
          >
            Open for trading
          </Button>
          <Button
            onClick={() => navigate('/bidding')}
            sx={btnStyle}
            startIcon={<Icon name="target" size={16} />}
          >
            Open for bidding
          </Button>
        </Box>
      </Box>
    </Modal>
  );
}

const fieldText: SxProps<Theme> = {
  fontSize: 13.5,
  color: colors.heading,
};

const btnStyle: SxProps<Theme> = {
  textTransform: 'none',
  fontWeight: 600,
  color: colors.text,
  borderColor: colors.borderStrong,
};

const primaryBtn: SxProps<Theme> = {
  textTransform: 'none',
  fontWeight: 600,
  backgroundColor: colors.primary,
  color: colors.surface,
  '&:hover': { backgroundColor: colors.primaryHover },
};

const dangerBtn: SxProps<Theme> = {
  textTransform: 'none',
  fontWeight: 600,
  color: colors.error,
  borderColor: colors.error,
};
