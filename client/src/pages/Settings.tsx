import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material/Select';

import PageHead from '../components/ui/PageHead';
import SectionCard from '../components/ui/SectionCard';
import Callout from '../components/ui/Callout';
import LoadingState from '../components/ui/LoadingState';
import Field from '../components/ui/Field';
import { colors } from '../theme/colors';
import { getUser } from '../utils/sessionUtils';
import { getSettings, updateSettings } from '../api/settings.api';
import { Role } from '@shared/types/user.types';
import { errorMessageFrom } from '../utils/errorMessage';
import {
  COMPLIANCE_LIMIT_BOUNDS,
  DEFAULT_COMPLIANCE_LIMITS,
  DEFAULT_TIMEZONE,
  SUPPORTED_TIMEZONES,
  type CompanySettings,
  type ComplianceLimits,
} from '@shared/types/settings.types';

interface LimitFieldSpec {
  key: keyof ComplianceLimits;
  label: string;
  unit: string;
  hint: string;
}

const LIMIT_FIELDS: LimitFieldSpec[] = [
  {
    key: 'maxDailyHours',
    label: 'Maximum hours per day',
    unit: 'hours',
    hint: 'No employee may be scheduled beyond this in a single day.',
  },
  {
    key: 'maxMonthlyHours',
    label: 'Maximum hours per month',
    unit: 'hours',
    hint: 'Full-time equivalent ceiling per calendar month.',
  },
  {
    key: 'minRestHours',
    label: 'Minimum rest between shifts',
    unit: 'hours',
    hint: 'Gap required between the end of one shift and the start of the next.',
  },
];

const errorMessage = (err: unknown, fallback: string): string =>
  errorMessageFrom(err, fallback);

export default function Settings() {
  const user = getUser();
  const isAdmin = user?.role === Role.Admin;

  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [draft, setDraft] = useState<Record<keyof ComplianceLimits, string>>({
    maxDailyHours: '',
    maxMonthlyHours: '',
    minRestHours: '',
  });
  const [timezone, setTimezone] = useState<string>(DEFAULT_TIMEZONE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    severity: 'success' | 'error';
    message: string;
  } | null>(null);

  const applySettings = (s: CompanySettings) => {
    setSettings(s);
    setTimezone(s.timezone);
    setDraft({
      maxDailyHours: String(s.maxDailyHours),
      maxMonthlyHours: String(s.maxMonthlyHours),
      minRestHours: String(s.minRestHours),
    });
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      applySettings(await getSettings());
    } catch (err: unknown) {
      setError(errorMessage(err, 'Could not load your settings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const parsed: ComplianceLimits = {
    maxDailyHours: Number(draft.maxDailyHours),
    maxMonthlyHours: Number(draft.maxMonthlyHours),
    minRestHours: Number(draft.minRestHours),
  };

  const fieldError = (key: keyof ComplianceLimits): string | null => {
    const raw = draft[key];
    if (raw.trim() === '') return 'Required';
    const value = Number(raw);
    if (!Number.isFinite(value)) return 'Must be a number';
    const bounds = COMPLIANCE_LIMIT_BOUNDS[key];
    if (value < bounds.min || value > bounds.max) {
      return `Between ${bounds.min} and ${bounds.max}`;
    }
    return null;
  };

  // Mirrors the server rule: a rest period that leaves no room for the daily
  // cap makes every roster infeasible.
  const combinationError =
    Number.isFinite(parsed.maxDailyHours) &&
    Number.isFinite(parsed.minRestHours) &&
    parsed.maxDailyHours + parsed.minRestHours > 24
      ? 'Daily maximum plus rest period cannot exceed 24 hours — no roster could satisfy both.'
      : null;

  const hasFieldError = LIMIT_FIELDS.some((f) => fieldError(f.key) !== null);
  const dirty =
    settings !== null &&
    (parsed.maxDailyHours !== settings.maxDailyHours ||
      parsed.maxMonthlyHours !== settings.maxMonthlyHours ||
      parsed.minRestHours !== settings.minRestHours ||
      timezone !== settings.timezone);

  // Saving the defaults unchanged still counts: it is how an owner confirms
  // them, which is the first step on the getting-started checklist.
  const unconfirmed = settings !== null && settings.confirmed === false;
  const canSave =
    isAdmin && (dirty || unconfirmed) && !hasFieldError && !combinationError;

  const handleSave = async () => {
    setSaving(true);
    try {
      applySettings(await updateSettings({ ...parsed, timezone }));
      setToast({
        severity: 'success',
        message: 'Limits saved. New rosters are solved against them.',
      });
    } catch (err: unknown) {
      setToast({
        severity: 'error',
        message: errorMessage(err, 'Could not save your settings.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setTimezone(DEFAULT_TIMEZONE);
    setDraft({
      maxDailyHours: String(DEFAULT_COMPLIANCE_LIMITS.maxDailyHours),
      maxMonthlyHours: String(DEFAULT_COMPLIANCE_LIMITS.maxMonthlyHours),
      minRestHours: String(DEFAULT_COMPLIANCE_LIMITS.minRestHours),
    });
  };

  return (
    <>
      <PageHead
        title="Settings"
        subtitle="Your venue, its timezone, and the hour and rest limits every roster is checked against."
      />

      <Stack spacing={2}>
        {error && (
          <Callout tone="err" title="Could not load settings">
            {error}
          </Callout>
        )}

        <SectionCard title="Workspace">
          <Stack spacing={0.5}>
            <Typography
              sx={{ fontSize: 14, fontWeight: 600, color: colors.heading }}
            >
              {settings?.companyName || user?.company_name || '—'}
            </Typography>
            <Typography variant="body2" sx={{ color: colors.secondary }}>
              Renaming a workspace is not available yet — get in touch if you
              need it changed.
            </Typography>
          </Stack>
        </SectionCard>

        <SectionCard
          title="Hour and rest limits"
          actions={
            isAdmin ? (
              <Stack direction="row" spacing={1}>
                <Button variant="text" onClick={handleReset} disabled={saving}>
                  Restore defaults
                </Button>
                <Button
                  variant="contained"
                  onClick={handleSave}
                  disabled={!canSave || saving}
                >
                  {saving
                    ? 'Saving…'
                    : unconfirmed && !dirty
                      ? 'Confirm limits'
                      : 'Save limits'}
                </Button>
              </Stack>
            ) : undefined
          }
        >
          {loading ? (
            <LoadingState label="Loading settings…" />
          ) : (
            <Stack spacing={2}>
              <Typography variant="body2" sx={{ color: colors.secondary }}>
                The auto-scheduler treats these as hard rules: a shift that
                would break one stays open, and it tells you why. The publish
                check and the HR rule-breach feed use the same numbers. These
                are your venue's limits, not an award interpretation; check your
                award for what applies to your staff.
              </Typography>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
                  gap: '16px',
                }}
              >
                {LIMIT_FIELDS.map((f) => {
                  const err = fieldError(f.key);
                  return (
                    <Field key={f.key} label={f.label} hint={f.hint}>
                      <TextField
                        size="small"
                        type="number"
                        fullWidth
                        value={draft[f.key]}
                        disabled={!isAdmin}
                        error={!!err}
                        helperText={err ?? ' '}
                        onChange={(e) =>
                          setDraft((d) => ({ ...d, [f.key]: e.target.value }))
                        }
                        inputProps={{
                          min: COMPLIANCE_LIMIT_BOUNDS[f.key].min,
                          max: COMPLIANCE_LIMIT_BOUNDS[f.key].max,
                          step: 0.5,
                          'aria-label': f.label,
                        }}
                      />
                    </Field>
                  );
                })}
              </Box>

              <Field
                label="Venue timezone"
                htmlFor="venue-timezone"
                hint="Decides where a day starts, so the daily cap and the rest period are measured against your trading day."
              >
                <Select
                  size="small"
                  labelId="venue-timezone-label"
                  id="venue-timezone"
                  value={timezone}
                  disabled={!isAdmin}
                  onChange={(e: SelectChangeEvent) =>
                    setTimezone(e.target.value)
                  }
                  sx={{ minWidth: 260 }}
                >
                  {SUPPORTED_TIMEZONES.map((tz) => (
                    <MenuItem key={tz} value={tz}>
                      {tz.replace(/_/g, ' ')}
                    </MenuItem>
                  ))}
                </Select>
              </Field>

              {combinationError && (
                <Callout tone="warn" title="These cannot both hold">
                  {combinationError}
                </Callout>
              )}

              {!isAdmin && (
                <Callout tone="info" title="Read-only">
                  These are the limits your rosters are checked against. Only an
                  admin can change them.
                </Callout>
              )}
            </Stack>
          )}
        </SectionCard>
      </Stack>

      <Snackbar
        open={!!toast}
        autoHideDuration={4000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {toast ? (
          <Alert severity={toast.severity} onClose={() => setToast(null)}>
            {toast.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </>
  );
}
