import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

import { Link as RouterLink } from 'react-router-dom';
import { TextField, Button, Stack, Alert } from '@mui/material';

import AuthLayout from '../components/AuthLayout';
import { BACKEND_URL } from '../config';
import { useAuth } from '../context/AuthContext';
import { getUser } from '../utils/sessionUtils';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Redirect if already logged in
  useEffect(() => {
    if (getUser()) navigate('/dashboard', { replace: true });
  }, [navigate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);

    try {
      // authenticate user
      const loginRes = await axios.post(`${BACKEND_URL}/auth/login`, form);
      const user = {
        id: loginRes.data.user.id as string,
        email: loginRes.data.user.email as string,
      };

      // fetch extended profile
      const profileRes = await axios.post(`${BACKEND_URL}/auth/profile`, {
        userId: user.id,
      });
      const fullUser = { ...user, ...profileRes.data };

      // store session globally with localStorage
      login(fullUser);

      // redirect to dashboard
      setMsg({ type: 'success', text: 'Logged in successfully!' });
      setTimeout(() => navigate('/dashboard', { replace: true }), 600);
    } catch (err: unknown) {
      let errorMessage = 'Login failed.';

      if (axios.isAxiosError(err) && err.response?.data?.error) {
        errorMessage = err.response.data.error;
      }

      setMsg({
        type: 'error',
        text: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to see your roster."
      foot={
        <>
          No account yet?{' '}
          <RouterLink to="/register" style={{ color: 'inherit' }}>
            Start a 14-day trial
          </RouterLink>
        </>
      }
    >
      {msg && (
        <Alert severity={msg.type} sx={{ mb: 2 }}>
          {msg.text}
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <Stack spacing={2}>
          <TextField
            label="Email"
            type="email"
            name="email"
            required
            value={form.email}
            onChange={handleChange}
            fullWidth
          />
          <TextField
            label="Password"
            type="password"
            name="password"
            required
            value={form.password}
            onChange={handleChange}
            fullWidth
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={loading}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </Stack>
      </form>
    </AuthLayout>
  );
}
