import type { SxProps, Theme } from '@mui/material/styles';
import { type ReactNode } from 'react';
import { Alert, AlertTitle, Box } from '@mui/material';

export type CalloutTone = 'info' | 'warn' | 'err' | 'success';

const SEVERITY: Record<CalloutTone, 'info' | 'warning' | 'error' | 'success'> =
  {
    info: 'info',
    warn: 'warning',
    err: 'error',
    success: 'success',
  };

// `.callout` — bordered soft-bg alert with optional title + trailing action.
export default function Callout({
  tone = 'info',
  title,
  children,
  action,
  sx,
}: {
  tone?: CalloutTone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  sx?: SxProps<Theme>;
}) {
  return (
    <Alert
      severity={SEVERITY[tone]}
      icon={false}
      sx={[
        { alignItems: 'flex-start', '& .MuiAlert-message': { width: '100%' } },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {title && (
        <AlertTitle sx={{ margin: 0, fontWeight: 600 }}>{title}</AlertTitle>
      )}
      <Box
        component="div"
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1,
          flexWrap: 'wrap',
        }}
      >
        <div>{children}</div>
        {action}
      </Box>
    </Alert>
  );
}
