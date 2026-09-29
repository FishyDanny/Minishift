import { useState } from 'react';
import axios from 'axios';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Button,
  FormControl,
  InputLabel,
  OutlinedInput,
  Stack,
} from '@mui/material';

import AuthLayout from '../components/AuthLayout';
import { BACKEND_URL } from '../config';
import { errorMessageFrom } from '../utils/errorMessage';

/**
 * Ask for a password reset link (#74). The server answers the same way
 * whether or not the address has an account, and so does this page.
 */
export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const res = await axios.post<{ message: string }>(
        `${BACKEND_URL}/auth/forgot-password`,
        { email },
      );
      setSent(res.data.message);
    } catch (err: unknown) {
      setError(errorMessageFrom(err, 'Could not send a reset link.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the email you sign in with and we will send you a link to choose a new password."
      foot={
        <RouterLink to="/login" style={{ color: 'inherit' }}>
          Back to sign in
        </RouterLink>
      }
    >
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {sent ? (
        <Alert severity="success">
          {sent} Nothing after a few minutes? Check your spam folder, or ask
          your manager to check the email on your account.
        </Alert>
      ) : (
        <form onSubmit={submit}>
          <Stack spacing={2}>
            <FormControl required fullWidth variant="outlined">
              <InputLabel htmlFor="forgot-email">Email</InputLabel>
              <OutlinedInput
                id="forgot-email"
                label="Email"
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormControl>
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={sending}
            >
              {sending ? 'Sending…' : 'Send reset link'}
            </Button>
          </Stack>
        </form>
      )}
    </AuthLayout>
  );
}
