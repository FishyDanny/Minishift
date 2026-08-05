import { type ReactNode } from 'react';
import Chip from '@mui/material/Chip';
import { colors } from '../../theme/colors';

export type BadgeTone =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'primary'
  | 'pro'
  | 'premium'
  | 'outline'
  | 'mono';

const COLOR_MAP: Record<
  BadgeTone,
  'default' | 'success' | 'warning' | 'error' | 'info' | 'primary' | 'secondary'
> = {
  neutral: 'secondary',
  success: 'success',
  warning: 'warning',
  error: 'error',
  info: 'info',
  primary: 'primary',
  pro: 'default',
  premium: 'default',
  outline: 'default',
  mono: 'default',
};

// `.badge` — pill status/tag. pro/premium/mono/outline use theme Chip variants.
export default function Badge({
  tone = 'neutral',
  children,
  size = 'medium',
}: {
  tone?: BadgeTone;
  children: ReactNode;
  size?: 'small' | 'medium';
}) {
  const customVariant =
    tone === 'pro' ||
    tone === 'premium' ||
    tone === 'mono' ||
    tone === 'outline'
      ? tone
      : undefined;
  return (
    <Chip
      label={children}
      size={size === 'small' ? 'small' : 'medium'}
      color={COLOR_MAP[tone]}
      variant={customVariant}
      sx={
        tone === 'neutral'
          ? { backgroundColor: colors.surface2, color: colors.secondary }
          : undefined
      }
    />
  );
}
