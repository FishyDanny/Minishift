import { Avatar as MuiAvatar } from '@mui/material';
import { colors } from '../../theme/colors';

// `.avatar` — initials avatar. tone cycles deterministically by name.
const TONES = [
  { bg: colors.primarySoft, color: colors.primaryHover },
  { bg: '#fef3c7', color: '#92400E' },
  { bg: '#dcfce7', color: '#15803d' },
  { bg: '#fce7f3', color: '#9d174d' },
];

function initials(name?: string): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Avatar({
  name,
  src,
  size = 26,
  tone,
}: {
  name?: string;
  src?: string;
  size?: number;
  /** Force a tone (0-3); defaults to a hash of the name. */
  tone?: number;
}) {
  const t = tone ?? (Math.abs(hash(name ?? '')) % TONES.length);
  const styled = TONES[t] ?? TONES[0];
  return (
    <MuiAvatar
      src={src}
      sx={{
        width: size,
        height: size,
        fontSize: Math.max(10, size * 0.36),
        fontFamily: colors.fontMono,
        backgroundColor: styled.bg,
        color: styled.color,
        border: `1px solid ${colors.border}`,
      }}
    >
      {initials(name)}
    </MuiAvatar>
  );
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}