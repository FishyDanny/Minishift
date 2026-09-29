import type { SxProps, Theme } from '@mui/material/styles';
import { useCallback, useEffect, useState } from 'react';
import { Button, Box, Typography, Divider } from '@mui/material';
import { colors } from '../../theme/colors';
import { Modal, Callout, LoadingState } from '../ui';
import { weekNumber } from './types';
import { getPublishPreview, publishWeek } from '../../api/rosterPublish.api';
import { errorMessageFrom } from '../../utils/errorMessage';
import type {
  RosterPublishPreview,
  RosterPublishResult,
} from '@shared/types/roster.types';

interface PublishRosterModalProps {
  open: boolean;
  onClose: () => void;
  weekStart: Date;
  onPublished: (
    preview: RosterPublishPreview,
    result: RosterPublishResult,
  ) => void;
  onError: (message: string) => void;
}

/**
 * The publish confirmation.
 *
 * Everything here is read from the week being published. The previous version
 * of this dialog was a mockup left wired in: it always reported the same rest
 * breach for an employee named Jordan T. whether or not the roster contained
 * one, derived total hours as shift-count times five, and quoted a labour cost
 * as shift-count times 197. It also promised staff would be "notified by email
 * + push", which no part of the system does, and its Publish button closed the
 * dialog without telling the server anything.
 *
 * There is no cost line now. The schema holds no pay rates, so the honest
 * number does not exist.
 */
export default function PublishRosterModal({
  open,
  onClose,
  weekStart,
  onPublished,
  onError,
}: PublishRosterModalProps) {
  const [preview, setPreview] = useState<RosterPublishPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  const weekStartIso = weekStart.toISOString();

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setPreview(await getPublishPreview(new Date(weekStartIso)));
    } catch (e) {
      setPreview(null);
      setLoadError(errorMessageFrom(e, 'Could not read this week.'));
    } finally {
      setLoading(false);
    }
  }, [weekStartIso]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const handlePublish = async () => {
    if (!preview) return;
    setPublishing(true);
    try {
      const result = await publishWeek(new Date(weekStartIso));
      onPublished(preview, result);
    } catch (e) {
      onError(errorMessageFrom(e, 'Could not publish this week.'));
    } finally {
      setPublishing(false);
    }
  };

  const nothingToPublish = preview !== null && preview.totalShifts === 0;
  const violations = preview?.violations ?? [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          Publish roster —{' '}
          <span style={{ fontFamily: colors.fontMono }}>
            Week {weekNumber(weekStart)}
          </span>
        </Box>
      }
      foot={
        <>
          <Button onClick={onClose} sx={btnStyle}>
            {violations.length > 0 ? 'Fix first' : 'Cancel'}
          </Button>
          <Button
            onClick={() => void handlePublish()}
            disabled={loading || publishing || nothingToPublish || !preview}
            sx={violations.length > 0 ? dangerBtn : primaryBtn}
          >
            {publishing
              ? 'Publishing…'
              : violations.length > 0
                ? 'Publish anyway'
                : 'Publish'}
          </Button>
        </>
      }
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {loading && <LoadingState label="Checking this week…" />}

        {loadError && (
          <Callout tone="err" title="Could not check this week.">
            {loadError}
          </Callout>
        )}

        {preview && !loading && (
          <>
            <Typography sx={{ color: colors.secondary, fontSize: 13 }}>
              Publishing records this week as final and saves a receipt: who
              published, when, your limits and what this check found.{' '}
              {preview.emailEnabled
                ? 'Each rostered person is emailed their shifts for the week.'
                : 'Staff see their shifts when they sign in. Email is not switched on yet, so nobody is emailed: tell your team the roster is up however you normally would.'}
            </Typography>

            {nothingToPublish && (
              <Callout tone="warn" title="There are no shifts in this week.">
                Add shifts to the roster, or run the auto-scheduler, before
                publishing.
              </Callout>
            )}

            {violations.length === 0 && !nothingToPublish && (
              <Callout tone="success" title="No shift breaks your limits.">
                Every rostered shift sits inside your configured daily, monthly
                and rest limits.
              </Callout>
            )}

            {violations.map((v, i) => (
              <Callout
                key={`${v.employeeId}-${v.rule}-${i}`}
                tone="warn"
                title={ruleTitle(v.rule)}
              >
                {v.detail}
              </Callout>
            ))}

            {preview.unassignedShifts > 0 && (
              <Callout
                tone="warn"
                title={`${preview.assignedShifts} of ${preview.totalShifts} shifts assigned.`}
              >
                {preview.unassignedShifts === 1
                  ? '1 shift still has nobody on it.'
                  : `${preview.unassignedShifts} shifts still have nobody on them.`}
              </Callout>
            )}

            {preview.alreadyPublished && (
              <Callout
                tone="warn"
                title="This week has already been published."
              >
                Publishing again re-stamps it with the current roster.
              </Callout>
            )}

            <Divider sx={{ borderColor: colors.border }} />
            <SummaryRow
              label="Shifts"
              value={`${preview.assignedShifts} assigned / ${preview.totalShifts} total`}
            />
            <SummaryRow label="Total hours" value={`${preview.totalHours}h`} />
            <SummaryRow
              label="Staff rostered"
              value={`${preview.staffCount}`}
            />
          </>
        )}
      </Box>
    </Modal>
  );
}

const ruleTitle = (
  rule: RosterPublishPreview['violations'][number]['rule'],
) => {
  if (rule === 'daily') return 'Daily maximum exceeded.';
  if (rule === 'monthly') return 'Monthly cap exceeded.';
  return 'Rest period breach.';
};

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <Box
      sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}
    >
      <Typography component="span" sx={{ color: colors.secondary }}>
        {label}
      </Typography>
      <Box
        component="b"
        sx={{ fontFamily: colors.fontMono, color: colors.heading }}
      >
        {value}
      </Box>
    </Box>
  );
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

const dangerBtn: SxProps<Theme> = {
  textTransform: 'none',
  fontWeight: 600,
  backgroundColor: colors.error,
  color: colors.surface,
  '&:hover': { backgroundColor: '#b91c1c' },
};
