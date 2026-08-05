import type { SxProps, Theme } from '@mui/material/styles';
import { Button, Box, Typography, Divider } from '@mui/material';
import { colors } from '../../theme/colors';
import { Modal, Callout } from '../ui';
import { weekNumber } from './types';

interface PublishRosterModalProps {
  open: boolean;
  onClose: () => void;
  weekStart: Date;
  totalShifts: number;
  unassigned: number;
  onPublish: () => void;
}

export default function PublishRosterModal({
  open,
  onClose,
  weekStart,
  totalShifts,
  unassigned,
  onPublish,
}: PublishRosterModalProps) {
  const assigned = Math.max(0, totalShifts - unassigned);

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
            Fix first
          </Button>
          <Button onClick={onPublish} sx={dangerBtn}>
            Publish anyway
          </Button>
        </>
      }
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography sx={{ color: colors.secondary, fontSize: 13 }}>
          Staff will be notified by email + push once published. Review the
          compliance summary below.
        </Typography>

        <Callout tone="warn" title="1 warning — 10-hour rest breach.">
          Jordan T. closes Mon 21:00 and opens Tue 06:00 (9h gap). Publishing
          may violate the rest-period rule.
        </Callout>

        <Callout
          tone="success"
          title={`${assigned} of ${totalShifts} shifts assigned.`}
        >
          {unassigned} unassigned shifts will be auto-opened for bidding.
        </Callout>

        <Divider sx={{ borderColor: colors.border }} />
        <SummaryRow
          label="Total hours"
          value={`${(totalShifts * 5).toFixed(0)}h`}
        />
        <SummaryRow
          label="Estimated labour cost"
          value={`$${(totalShifts * 197).toLocaleString('en-AU')}`}
        />
        <SummaryRow label="Staff notified" value={`${Math.max(1, assigned)}`} />
      </Box>
    </Modal>
  );
}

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

const dangerBtn: SxProps<Theme> = {
  textTransform: 'none',
  fontWeight: 600,
  backgroundColor: colors.error,
  color: colors.surface,
  '&:hover': { backgroundColor: '#b91c1c' },
};
