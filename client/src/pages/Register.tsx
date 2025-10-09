import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Container from '@mui/material/Container';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../helpers/session';

export default function Register() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', password: '', companyName: '', inviteCode: '',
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
    } catch (err: any) {
      setMsg({ type: 'error', text: err?.response?.data?.error ?? 'Registration failed.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container sx={{ py: 6, maxWidth: 560 }}>
      <Typography variant="h4" gutterBottom>Create your account</Typography>
      {msg && <Alert severity={msg.type} sx={{ mb: 2 }}>{msg.text}</Alert>}

      <form onSubmit={submit}>
        <Stack spacing={2}>
          <Stack direction="row" spacing={2}>
            <TextField label="First name" fullWidth required
              value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })}/>
            <TextField label="Last name" fullWidth required
              value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })}/>
          </Stack>
          <TextField label="Email" type="email" required
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}/>
          <TextField label="Password" type="password" required
            value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}/>
          <TextField label="Company name (to create one)" fullWidth
            value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })}/>
          <TextField label="Invite code (to join instead)" fullWidth
            value={form.inviteCode} onChange={(e) => setForm({ ...form, inviteCode: e.target.value })}/>

          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? 'Registering…' : 'Register'}
          </Button>
        </Stack>
      </form>
    </Container>
  );
}
