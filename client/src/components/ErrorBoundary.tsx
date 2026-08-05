import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { colors } from '../theme/colors';
import Icon from './ui/Icon';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

// Catches render-time crashes anywhere below it so a thrown component shows a
// recoverable page instead of React Router's developer screen with a raw
// stack trace. The error itself goes to the console for debugging.
export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled render error:', error, info.componentStack);
  }

  private handleReload = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  private handleHome = () => {
    this.setState({ hasError: false });
    window.location.assign('/dashboard');
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <Box
        sx={{
          minHeight: '60vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <Stack spacing={1.5} alignItems="center" sx={{ maxWidth: 420 }}>
          <Icon name="alert" size={28} sx={{ color: colors.tertiary }} />
          <Typography
            sx={{ fontSize: 15, fontWeight: 600, color: colors.heading }}
          >
            Something went wrong on this screen
          </Typography>
          <Typography
            variant="body2"
            sx={{ color: colors.secondary, textAlign: 'center' }}
          >
            Your roster data is safe. Reload the page to try again, or head back
            to the dashboard.
          </Typography>
          <Stack direction="row" spacing={1} sx={{ pt: 1 }}>
            <Button variant="contained" onClick={this.handleReload}>
              Reload
            </Button>
            <Button variant="outlined" onClick={this.handleHome}>
              Back to dashboard
            </Button>
          </Stack>
        </Stack>
      </Box>
    );
  }
}
