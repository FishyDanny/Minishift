import { Alert, Button } from '@mui/material';

// `.callout.err` — error banner with optional retry.
export default function ErrorAlert({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Alert
      severity="error"
      icon={false}
      sx={{
        mb: 2,
        alignItems: 'center',
        '& .MuiAlert-message': { width: '100%' },
      }}
      action={
        onRetry ? (
          <Button
            size="small"
            variant="outlined"
            onClick={onRetry}
            sx={{ color: 'inherit', borderColor: 'currentColor' }}
          >
            Retry
          </Button>
        ) : undefined
      }
    >
      {message}
    </Alert>
  );
}
