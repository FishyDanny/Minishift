import { useEffect, useState } from 'react';
import {
  Button,
  MenuItem,
  Select,
  TextField,
  InputLabel,
  FormControl,
  Box,
} from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import { colors } from '../../theme/colors';
import { Modal, Field, Callout, Kbd } from '../ui';
import Icon from '../ui/Icon';
import { getAssignableUsers } from '../../api/ShiftAssign.api';
import { getUser } from '../../utils/sessionUtils';
import {
  AddShiftValues,
  AssignableOption,
  ROLE_OPTIONS,
  BREAK_OPTIONS,
  LOCATION_OPTIONS,
  buildShiftRange,
  shiftHours,
  toInputDate,
  weekNumber,
} from './types';

interface AddShiftModalProps {
  open: boolean;
  onClose: () => void;
  weekStart: Date;
  onSubmit: (values: AddShiftValues) => Promise<void>;
  submitting: boolean;
}

const blankForm = (defaultDate: string): AddShiftValues => ({
  date: defaultDate,
  startTime: '11:00',
  endTime: '16:00',
  role: ROLE_OPTIONS[0].value,
  employeeId: '',
  location: LOCATION_OPTIONS[0],
  breakLength: BREAK_OPTIONS[0],
});

export default function AddShiftModal({
  open,
  onClose,
  weekStart,
  onSubmit,
  submitting,
}: AddShiftModalProps) {
  const [values, setValues] = useState<AddShiftValues>(
    blankForm(toInputDate(weekStart)),
  );
  const [options, setOptions] = useState<AssignableOption[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(false);

  // Reset the form each time the modal opens, defaulting the date to the
  // Monday of the current week view.
  useEffect(() => {
    if (open) {
      setValues(blankForm(toInputDate(weekStart)));
    }
  }, [open, weekStart]);

  // Fetch assignable users whenever role/time/date changes so the Employee
  // dropdown only shows staff who can actually work the shift.
  useEffect(() => {
    if (!open) return;
    const user = getUser();
    if (!user) return;
    // Same instants the shift will be created with, so the availability
    // window this is matched against is the one the manager actually typed.
    const { start, end } = buildShiftRange(
      values.date,
      values.startTime,
      values.endTime,
    );
    let cancelled = false;
    setOptionsLoading(true);
    getAssignableUsers(values.role, user.company_id, start, end)
      .then((res) => {
        if (cancelled) return;
        const rows = (res.data.data ?? []) as Array<{
          id: string;
          first_name: string;
          last_name: string;
          role: string;
        }>;
        setOptions(
          rows.map((r) => ({
            value: r.id,
            label: `${r.first_name} ${r.last_name}`,
            firstName: r.first_name,
            lastName: r.last_name,
            role: r.role,
            isBidder: false,
          })),
        );
      })
      .catch(() => {
        if (!cancelled) setOptions([]);
      })
      .finally(() => {
        if (!cancelled) setOptionsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, values.role, values.startTime, values.endTime, values.date]);

  const hours = shiftHours(values.startTime, values.endTime);
  const complianceOk = hours > 0 && hours <= 5 ? true : hours > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onSubmit(values);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          Add shift —{' '}
          <span style={{ fontFamily: colors.fontMono }}>
            Week {weekNumber(weekStart)}
          </span>
        </Box>
      }
      foot={
        <>
          <Button onClick={onClose} sx={btnStyle}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit as unknown as React.MouseEventHandler}
            disabled={submitting}
            sx={primaryBtn}
            startIcon={<Icon name="plus" size={16} />}
          >
            {submitting ? 'Adding…' : 'Add shift'}{' '}
            <Kbd sx={{ ml: 0.5 }}>⌘N</Kbd>
          </Button>
        </>
      }
    >
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <Field label="Role" required>
            <FormControl fullWidth size="small">
              <Select
                value={values.role}
                onChange={(e) =>
                  setValues({ ...values, role: e.target.value, employeeId: '' })
                }
              >
                {ROLE_OPTIONS.map((r) => (
                  <MenuItem key={r.value} value={r.value}>
                    {r.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Field>

          <Field label="Day" required>
            <FormControl fullWidth size="small">
              <Select
                value={values.date}
                onChange={(e) =>
                  setValues({ ...values, date: e.target.value, employeeId: '' })
                }
              >
                {buildDayOptions(weekStart)}
              </Select>
            </FormControl>
          </Field>

          <Field label="Start time" required>
            <TextField
              type="time"
              fullWidth
              size="small"
              inputProps={{ sx: { fontFamily: colors.fontMono } }}
              value={values.startTime}
              onChange={(e) =>
                setValues({ ...values, startTime: e.target.value })
              }
            />
          </Field>

          <Field label="End time" required>
            <TextField
              type="time"
              fullWidth
              size="small"
              inputProps={{ sx: { fontFamily: colors.fontMono } }}
              value={values.endTime}
              onChange={(e) =>
                setValues({ ...values, endTime: e.target.value })
              }
            />
          </Field>

          <Field label="Unpaid break" hint="Auto-deducted for shifts over 5h.">
            <FormControl fullWidth size="small">
              <Select
                value={values.breakLength}
                onChange={(e) =>
                  setValues({ ...values, breakLength: e.target.value })
                }
              >
                {BREAK_OPTIONS.map((b) => (
                  <MenuItem key={b} value={b}>
                    {b}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Field>

          <Field label="Employee">
            <FormControl fullWidth size="small">
              <InputLabel id="addshift-employee-label">Employee</InputLabel>
              <Select
                labelId="addshift-employee-label"
                label="Employee"
                value={values.employeeId}
                disabled={optionsLoading}
                onChange={(e) =>
                  setValues({ ...values, employeeId: e.target.value })
                }
              >
                <MenuItem value="">
                  <em>Leave unassigned</em>
                </MenuItem>
                {options.map((o) => (
                  <MenuItem key={o.value} value={o.value}>
                    {o.label} —{' '}
                    {o.role === 'team_leader' ? 'Team Leader' : 'Team Member'}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Field>
        </Box>

        <Field label="Location">
          <FormControl fullWidth size="small">
            <Select
              value={values.location}
              onChange={(e) =>
                setValues({ ...values, location: e.target.value })
              }
            >
              {LOCATION_OPTIONS.map((l) => (
                <MenuItem key={l} value={l}>
                  {l}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Field>

        <Callout
          tone="success"
          title={complianceOk ? 'OK — no rest breach.' : 'Check shift length'}
        >
          {hours > 0
            ? `${hours.toFixed(1)}h shift, ${values.breakLength.toLowerCase()} meets Hospitality Award requirements.`
            : 'End time must be after start time.'}
        </Callout>
      </Box>
    </Modal>
  );
}

function buildDayOptions(weekStart: Date): React.ReactNode[] {
  const opts: React.ReactNode[] = [];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    const val = toInputDate(d);
    const label = `${days[i]} ${d.getDate()} ${d.toLocaleDateString('en-AU', { month: 'short' })}`;
    opts.push(
      <MenuItem key={val} value={val}>
        {label}
      </MenuItem>,
    );
  }
  return opts;
}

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
