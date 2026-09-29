import { useState } from 'react';
import axios from 'axios';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Button,
  FormControl,
  FormHelperText,
  InputLabel,
  OutlinedInput,
  Stack,
} from '@mui/material';

import AuthLayout from '../components/AuthLayout';
import { BACKEND_URL } from '../config';
import { errorMessageFrom } from '../utils/errorMessage';
import {
  isStrongPassword,
  PASSWORD_RULE_MESSAGE,
} from '@shared/types/password';

/**
 * Choose a new password from an emailed link (#74). The token is in the query
 * string and the server checks it; this page only checks that the two
 * passwords match and meet the rule before sending.
 */
export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mismatch = confirm.length > 0 && confirm !== password;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isStrongPassword(password)) {
      setError(PASSWORD_RULE_MESSAGE);
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await axios.post(`${BACKEND_URL}/auth/reset-password`, {
        token,
        password,
      });
      setDone(true);
    } catch (err: unknown) {
      setError(errorMessageFrom(err, 'Could not change your password.'));
    } finally {
      setSaving(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout title="This link is incomplete">
        <Alert severity="warning" sx={{ mb: 2 }}>
          The reset link is missing its code. Open it again from the email, or
          ask for a new one.
        </Alert>
        <Button
          component={RouterLink}
          to="/forgot-password"
          variant="contained"
        >
          Ask for a new link
        </Button>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout title="Password changed">
        <Alert severity="success" sx={{ mb: 2 }}>
          Your password has been changed and you have been signed out everywhere
          else.
        </Alert>
        <Button component={RouterLink} to="/login" variant="contained">
          Sign in
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="At least 8 characters, with an uppercase letter, a lowercase letter and a number."
      foot={
        <RouterLink to="/forgot-password" style={{ color: 'inherit' }}>
          Ask for a new link
        </RouterLink>
      }
    >
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      <form onSubmit={submit}>
        <Stack spacing={2}>
          <FormControl required fullWidth variant="outlined">
            <InputLabel htmlFor="reset-password">New password</InputLabel>
            <OutlinedInput
              id="reset-password"
              label="New password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FormControl>
          <FormControl required fullWidth variant="outlined" error={mismatch}>
            <InputLabel htmlFor="reset-confirm">
              Confirm new password
            </InputLabel>
            <OutlinedInput
              id="reset-confirm"
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              aria-describedby={mismatch ? 'reset-confirm-help' : undefined}
            />
            {mismatch && (
              <FormHelperText id="reset-confirm-help">
                The two passwords do not match.
              </FormHelperText>
            )}
          </FormControl>
          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Change password'}
          </Button>
        </Stack>
      </form>
    </AuthLayout>
  );
}
