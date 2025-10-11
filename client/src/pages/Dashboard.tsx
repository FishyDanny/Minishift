import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Alert from '@mui/material/Alert';
import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../helpers/session';

export default function Dashboard() {
  const navigate = useNavigate();
  const [invite, setInvite] = useState<{ code: string; expiresAt: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const u = getUser();

  useEffect(() => {
    if (!u) navigate('/', { replace: true });
  }, [u, navigate]);

  if (!u) return null;

  const genCode = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${BACKEND_URL}/auth/generate-code`, { userId: u.id });
      setInvite({ code: res.data.code, expiresAt: res.data.expiresAt });
    } catch (err: any) {
      setInvite(null);
      alert(err?.response?.data?.error ?? 'Failed to generate code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container sx={{ py: 6, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <Typography variant="h4" gutterBottom>Dashboard</Typography>
      {/* <Typography variant="body1" sx={{ mb: 2 }}>
        Logged in as <b>{u.email}</b> — role: <b>{u.role}</b>
      </Typography>
      <Typography variant="body1" sx={{ mb: 2 }}>
        Company id: {u.company_id}
      </Typography> */}
        {u.role === 'admin' && (
          <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
            <Button variant="contained" onClick={genCode} disabled={loading}>
              {loading ? 'Generating…' : 'Generate Invite Code'}
            </Button>
          </Stack>
        )}

        {invite && (
          <Alert severity="success">
            Invite Code: <b>{invite.code}</b> — expires: {new Date(invite.expiresAt).toLocaleString()}
          </Alert>
        )}
      </Container>
  );
}
