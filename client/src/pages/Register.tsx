import { useEffect, useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';

import {
  Button,
  TextField,
  RadioGroup,
  FormControlLabel,
  Radio,
  Stack,
  Alert,
  Typography,
} from '@mui/material';

import AuthLayout from '../components/AuthLayout';
import { colors } from '../theme/colors';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import { errorMessageFrom } from '../utils/errorMessage';
import { useAuth } from '../context/AuthContext';
import LegalLinks from '../components/LegalLinks';

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  // An emailed invite links here with ?code=, so start on Join with the
  // code filled in (#73).
  const [params] = useSearchParams();
  const linkedCode = (params.get('code') ?? '').trim();
  const [orgOption, setOrgOption] = useState(linkedCode ? 'join' : 'create');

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
    inviteCode: linkedCode,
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
    } catch (err: unknown) {
      setMsg({
        type: 'error',
        text: errorMessageFrom(err, 'Registration failed.'),
      });
      setLoading(false);
      return;
    }

    // Sign straight in with the details just entered, rather than sending a
    // new owner to the login page to type them a second time.
    try {
      const loginRes = await axios.post(`${BACKEND_URL}/auth/login`, {
        email: form.email,
        password: form.password,
      });
      const user = {
        id: loginRes.data.user.id as string,
        email: loginRes.data.user.email as string,
      };
      const profileRes = await axios.post(`${BACKEND_URL}/auth/profile`, {
        userId: user.id,
      });
      login({ ...user, ...profileRes.data });
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      setMsg({
        type: 'success',
        text: `Your account is ready, but signing in failed (${errorMessageFrom(err, 'unknown error')}). Log in to continue.`,
      });
      setTimeout(() => navigate('/login'), 1500);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Free while payments are switched off. No card."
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
            {loading ? 'Creating your account…' : 'Create account'}
          </Button>
          <Typography
            variant="body2"
            sx={{ color: colors.secondary, textAlign: 'center' }}
          >
            Read how your information is handled: <LegalLinks />. Both are
            drafts pending legal review.
          </Typography>
        </Stack>
      </form>
    </AuthLayout>
  );
}
