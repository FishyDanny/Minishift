import { Box, Typography } from '@mui/material';
import { colors } from '../../theme/colors';

export interface TrialBannerProps {
  /** Days remaining in trial; null when not on trial / unknown. */
  daysLeft: number | null;
  onUpgrade: () => void;
}

// `.trial-banner` — warning-soft strip shown above page content while the
// company is on trial. Renders nothing once the trial has ended, once a paid
// plan is active, or while billing is switched off (daysLeft === null).
export default function TrialBanner({ daysLeft, onUpgrade }: TrialBannerProps) {
  if (daysLeft === null || daysLeft <= 0) return null;
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        backgroundColor: colors.warningSoft,
        border: '1px solid #fde68a',
        borderRadius: colors.radii.r,
        padding: '8px 12px',
        fontSize: 12.5,
        color: colors.warningText,
        // A string: a bare number in sx is theme spacing (12 x 8px).
        marginBottom: '12px',
        flexWrap: 'wrap',
      }}
    >
      <Typography
        component="span"
        sx={{
          backgroundColor: colors.warning,
          color: '#fff',
          fontWeight: 600,
          padding: '1px 7px',
          borderRadius: colors.radii.pill,
          fontSize: 10,
          fontFamily: colors.fontMono,
          letterSpacing: '0.04em',
        }}
      >
        TRIAL
      </Typography>
      <Box>
        <b>
          {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left
        </b>{' '}
        in your trial. Choose a plan to keep publishing rosters after it ends.
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }} />
      <Box
        component="button"
        onClick={onUpgrade}
        sx={{
          backgroundColor: colors.primary,
          color: '#fff',
          fontSize: 12,
          fontWeight: 600,
          padding: '5px 11px',
          borderRadius: colors.radii.sm,
          border: 'none',
          cursor: 'pointer',
          '&:hover': { backgroundColor: colors.primaryHover },
        }}
      >
        Choose a plan
      </Box>
    </Box>
  );
}
