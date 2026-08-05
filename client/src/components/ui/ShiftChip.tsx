import { type ReactNode } from 'react';
import { Box } from '@mui/material';
import { colors } from '../../theme/colors';

export type ShiftState = 'assigned' | 'unassigned' | 'past';

const STYLE: Record<
  ShiftState,
  { bg: string; border: string; text: string; opacity?: number }
> = {
  assigned: {
    bg: colors.assigned.bg,
    border: colors.assigned.border,
    text: colors.assigned.text,
  },
  unassigned: {
    bg: colors.unassigned.bg,
    border: colors.unassigned.border,
    text: colors.unassigned.text,
  },
  past: {
    bg: colors.surface2,
    border: colors.borderStrong,
    text: colors.secondary,
    opacity: 0.85,
  },
};

// `.shift-chip` — small bordered mono pill for a shift state.
export default function ShiftChip({
  state,
  children,
}: {
  state: ShiftState;
  children: ReactNode;
}) {
  const s = STYLE[state];
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        fontSize: 11,
        fontWeight: 500,
        padding: '2px 7px',
        borderRadius: colors.radii.sm,
        border: `1px solid ${s.border}`,
        backgroundColor: s.bg,
        color: s.text,
        fontFamily: colors.fontMono,
        opacity: s.opacity ?? 1,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </Box>
  );
}
