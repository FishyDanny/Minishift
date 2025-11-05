import { Button, Box, Container, Typography } from '@mui/material';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUser } from '../utils/sessionUtils';

export default function Home() {
  const navigate = useNavigate();

  useEffect(() => {
    const u = getUser();
    if (u) navigate('/dashboard', { replace: true });
  }, [navigate]);

  return (
    <Container
      maxWidth="md"
      sx={{
        py: 8,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
      }}
    >
      <Typography variant="h3" gutterBottom fontWeight="bold">
        Welcome to Shiftopia
      </Typography>

      <Typography variant="h6" color="text.secondary" sx={{ mb: 4 }}>
        The easiest way to create, manage and share shift schedules.
      </Typography>

      <Box sx={{ display: 'flex', gap: 2 }}>
        <Button variant="contained" onClick={() => navigate('/login')}>
          Login
        </Button>
        <Button variant="outlined" onClick={() => navigate('/register')}>
          Register
        </Button>
      </Box>
    </Container>
  );
}
