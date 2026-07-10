import { Outlet } from 'react-router-dom';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import Header from './components/Header';
import TrialBanner from './components/TrialBanner';
import { AuthProvider } from './context/AuthContext';
import { theme } from './theme/theme';

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <AuthProvider>
        <CssBaseline />
        <Header />
        <TrialBanner />
        <Outlet />
      </AuthProvider>
    </ThemeProvider>
  );
}
