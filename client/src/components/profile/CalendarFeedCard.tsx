import { useCallback, useEffect, useState } from 'react';
import { Box, Button, Stack, TextField, Typography } from '@mui/material';
import { colors } from '../../theme/colors';
import { Callout, LoadingState, SectionCard } from '../ui';
import {
  createCalendarFeed,
  deleteCalendarFeed,
  getCalendarFeedStatus,
} from '../../api/calendarFeed.api';
import { errorMessageFrom } from '../../utils/errorMessage';
import type {
  CalendarFeedLink,
  CalendarFeedStatus,
} from '@shared/types/calendar-feed.types';

const when = (iso: string | null): string =>
  iso
    ? new Date(iso).toLocaleString('en-AU', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'never';

/**
 * Your calendar link (#5): a private address that puts your published shifts
 * in Google, Apple or Outlook Calendar. The address is its own password, so
 * it is shown once, when it is made, and only a hash of it is kept.
 */
export default function CalendarFeedCard() {
  const [status, setStatus] = useState<CalendarFeedStatus | null>(null);
  const [link, setLink] = useState<CalendarFeedLink | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setStatus(await getCalendarFeedStatus());
    } catch (e: unknown) {
      setError(errorMessageFrom(e, 'Could not load your calendar link.'));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const make = async () => {
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const made = await createCalendarFeed();
      setLink(made);
      setStatus({ active: true, createdAt: made.createdAt, lastUsedAt: null });
    } catch (e: unknown) {
      setError(errorMessageFrom(e, 'Could not make a calendar link.'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteCalendarFeed();
      setLink(null);
      setStatus({ active: false, createdAt: null, lastUsedAt: null });
    } catch (e: unknown) {
      setError(errorMessageFrom(e, 'Could not remove your calendar link.'));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
    } catch {
      // No clipboard access (an older browser or an insecure page): the link
      // is already selected in the box for the person to copy by hand.
      setCopied(false);
    }
  };

  return (
    <SectionCard title="Calendar link">
      {!status && !error && <LoadingState label="Loading…" />}
      {error && (
        <Callout tone="err" sx={{ mb: 1.5 }}>
          {error}
        </Callout>
      )}
      {status && (
        <Stack spacing={1.5} alignItems="flex-start">
          <Typography variant="body2" sx={{ color: colors.secondary }}>
            Put your published shifts in your phone or computer calendar. The
            link shows your own shifts only: the venue, your role, the times and
            the place. Your calendar app refreshes it on its own schedule, so a
            change can take a while to appear.
          </Typography>

          {link && (
            <Box sx={{ width: '100%', display: 'grid', gap: 1 }}>
              <Callout tone="warn" title="Copy this link now">
                It is shown only once. Anyone who has it can read your published
                shifts, so do not post it anywhere public. If it gets out,
                replace it.
              </Callout>
              <TextField
                size="small"
                value={link.url}
                fullWidth
                inputProps={{
                  readOnly: true,
                  'aria-label': 'Your calendar link',
                  onFocus: (e) => e.currentTarget.select(),
                }}
              />
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Button variant="contained" onClick={() => void copy()}>
                  {copied ? 'Copied' : 'Copy link'}
                </Button>
                <Button variant="outlined" href={link.webcalUrl}>
                  Open in my calendar app
                </Button>
              </Stack>
            </Box>
          )}

          {!link && status.active && (
            <Typography variant="body2" sx={{ color: colors.text }}>
              You have a calendar link. Made {when(status.createdAt)}, last read{' '}
              {when(status.lastUsedAt)}. For safety it cannot be shown again; to
              get a link you can copy, replace it.
            </Typography>
          )}

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Button
              variant={status.active || link ? 'outlined' : 'contained'}
              onClick={() => void make()}
              disabled={busy}
            >
              {status.active ? 'Replace my link' : 'Create my link'}
            </Button>
            {status.active && (
              <Button
                variant="outlined"
                color="error"
                onClick={() => void remove()}
                disabled={busy}
              >
                Remove my link
              </Button>
            )}
          </Stack>
          {status.active && !link && (
            <Typography variant="caption" sx={{ color: colors.tertiary }}>
              Replacing or removing stops the old link working at once.
            </Typography>
          )}
        </Stack>
      )}
    </SectionCard>
  );
}
