import { type SxProps, type Theme } from '@mui/material/styles';
import { Box } from '@mui/material';
import { ICON_PATHS, type IconName } from './icons';

export interface IconProps {
  name: IconName | string;
  size?: number;
  sx?: SxProps<Theme>;
  /** Stroke colour override; defaults to currentColor (inherits text colour). */
  color?: string;
}

// Renders a mockup icon by inlining its inner SVG markup. The outer <svg>
// supplies viewBox/stroke attributes; the inner markup is the same as the
// spritesheet <symbol> contents from mockups/icons.js.
export default function Icon({ name, size = 20, sx, color }: IconProps) {
  return (
    <Box
      component="svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke={color ?? 'currentColor'}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      sx={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...sx }}
      // eslint-disable-next-line react/no-danger -- static, local icon markup
      dangerouslySetInnerHTML={{ __html: ICON_PATHS[name] ?? '' }}
    />
  );
}