import { Box, CircularProgress, Typography } from '@mui/material';
import { colors } from '../../theme/colors';

// Centred loading indicator with optional label.
export default function LoadingState({
  label,
  size = 24,
}: {
  label?: string;
  size?: number;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1.5,
        padding: '32px 20px',
      }}
    >
      <CircularProgress size={size} sx={{ color: colors.primary }} />
      {label && (
        <Typography variant="body2" sx={{ color: colors.secondary }}>
          {label}
        </Typography>
      )}
    </Box>
  );
}
