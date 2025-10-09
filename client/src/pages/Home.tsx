import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getUser } from '../helpers/session';

export default function Home() {
  const navigate = useNavigate();

  useEffect(() => {
    const u = getUser();
    if (u) navigate('/dashboard', { replace: true });
  }, [navigate]);

  return (
    <Container sx={{ py: 6 }}>
      <Typography variant="h3" gutterBottom>Shiftopia - Home Page</Typography>
      <Typography variant="body1">
        Please login or register
      </Typography>

    </Container>
  );
}
