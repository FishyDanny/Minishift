import { Outlet } from 'react-router-dom';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { AuthProvider } from './context/AuthContext';
import ErrorBoundary from './components/ErrorBoundary';
import { theme } from './theme/theme';

// Root element: providers + theme only. Layout (app shell vs public) is
// decided by the router's layout routes, each rendering an <Outlet />.
export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <AuthProvider>
        <CssBaseline />
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </AuthProvider>
    </ThemeProvider>
  );
}
