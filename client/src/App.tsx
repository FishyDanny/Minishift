import { Outlet } from 'react-router-dom';
import CssBaseline from '@mui/material/CssBaseline';
import Container from '@mui/material/Container';
import Header from './components/Header';
import { AuthProvider } from './context/AuthContext';

export default function App() {
  return (
    <AuthProvider>
      <CssBaseline />
      <Header />
      <Container maxWidth="lg">
        <Outlet />
      </Container>
    </AuthProvider>
  );
}
