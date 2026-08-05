import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

import {
  Button,
  TextField,
  RadioGroup,
  FormControlLabel,
  Radio,
  Stack,
  Alert,
} from '@mui/material';

import AuthLayout from '../components/AuthLayout';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';

export default function Register() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [orgOption, setOrgOption] = useState('create');

  const [msg, setMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    companyName: '',
    inviteCode: '',
  });

  useEffect(() => {
    if (getUser()) navigate('/dashboard', { replace: true });
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      await axios.post(`${BACKEND_URL}/auth/register`, form);
      setMsg({ type: 'success', text: 'Registered! Please log in.' });
      setTimeout(() => navigate('/login'), 900);
    } catch (err: unknown) {
      let errorMessage = 'Registration failed.';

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
      title="Create your account"
      subtitle="14 days free. No card required."
      foot={
        <>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'inherit' }}>
            Sign in
          </Link>
        </>
      }
    >
      {msg && (
        <Alert severity={msg.type} sx={{ mb: 2 }}>
          {msg.text}
        </Alert>
      )}

      <form onSubmit={submit}>
        <Stack spacing={2}>
          <Stack direction="row" spacing={2}>
            <TextField
              label="First name"
              fullWidth
              required
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            />
            <TextField
              label="Last name"
              fullWidth
              required
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            />
          </Stack>
          <TextField
            label="Email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <TextField
            label="Password"
            type="password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          {/* create/join an org */}
          <RadioGroup
            value={orgOption}
            onChange={(e) => setOrgOption(e.target.value)}
            row
          >
            <FormControlLabel
              value="create"
              control={<Radio />}
              label="Create Organisation"
            />
            <FormControlLabel
              value="join"
              control={<Radio />}
              label="Join Organisation"
            />
          </RadioGroup>

          {orgOption === 'create' && (
            <TextField
              label="Organisation Name"
              value={form.companyName}
              onChange={(e) =>
                setForm({ ...form, companyName: e.target.value })
              }
              fullWidth
            />
          )}
          {orgOption === 'join' && (
            <TextField
              label="Organisation Invite Code"
              value={form.inviteCode}
              onChange={(e) => setForm({ ...form, inviteCode: e.target.value })}
              fullWidth
            />
          )}
          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={loading}
          >
            {loading ? 'Creating your account…' : 'Start free trial'}
          </Button>
        </Stack>
      </form>
    </AuthLayout>
  );
}
