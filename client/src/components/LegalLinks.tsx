import { Link as RouterLink } from 'react-router-dom';
import { Box, Link } from '@mui/material';
import { colors } from '../theme/colors';

/**
 * Links to the draft Privacy Policy and Terms of Service (#75), shown on the
 * landing page footer, the sign-up form, Billing, the app sidebar and the
 * legal pages themselves.
 */
export default function LegalLinks({
  prefix,
  fontSize = 'inherit',
}: {
  prefix?: string;
  fontSize?: number | string;
}) {
  const linkSx = { color: 'inherit', textDecorationColor: 'currentColor' };
  return (
    <Box component="span" sx={{ color: colors.secondary, fontSize }}>
      {prefix}
      <Link component={RouterLink} to="/privacy" sx={linkSx}>
        Privacy Policy
      </Link>
      {' · '}
      <Link component={RouterLink} to="/terms" sx={linkSx}>
        Terms of Service
      </Link>
    </Box>
  );
}
