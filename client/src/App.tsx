import { Outlet } from 'react-router-dom';
import CssBaseline from '@mui/material/CssBaseline';
import Header from './components/Header';
import { AuthProvider } from './context/AuthContext';

export default function App() {
  asasgasg;
  return (
    <AuthProvider>
      <CssBaseline />
      <Header />
      <Outlet />
    </AuthProvider>
  );
}
