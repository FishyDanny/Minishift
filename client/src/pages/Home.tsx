import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { Container, Typography } from '@mui/material';

import { getUser } from '../utils/sessionUtils';

export default function Home() {
  const navigate = useNavigate();

  useEffect(() => {
    const u = getUser();
    if (u) navigate('/dashboard', { replace: true });
  }, [navigate]);

  return (
    <Container sx={{ py: 6 }}>
      <Typography variant="h3" gutterBottom>
        Shiftopia - Home Page
      </Typography>
      <Typography variant="body1">Please login or register</Typography>
    </Container>
  );
}
