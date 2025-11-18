import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Container,
  Typography,
  Divider,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Box,
  Avatar,
  Stack,
  Alert,
  Snackbar,
} from '@mui/material';
import { ExpandMore, Person, Email, Business, Work } from '@mui/icons-material';

import { getUser } from '../utils/sessionUtils';
import ShiftCalendar from '../components/ShiftCalendar';

export default function Dashboard() {
  const navigate = useNavigate();
  const u = getUser();
  const [notification, setNotification] = useState<{
    message: string;
    severity: 'success' | 'error';
  } | null>(null);

  useEffect(() => {
    if (!u) navigate('/', { replace: true });
  }, [u, navigate]);

  const handleNotificationClose = () => {
    setNotification(null);
  };

  const showNotification = (message: string, severity: 'success' | 'error') => {
    setNotification({ message, severity });
  };

  if (!u) return null;

  return (
    <Container sx={{ py: 2 }}>
      {/* Profile Details Section */}
      <Accordion
        sx={{
          borderRadius: 2,
          boxShadow: 3,
          '&:before': { display: 'none' },
        }}
      >
        <AccordionSummary
          expandIcon={<ExpandMore />}
          sx={{
            backgroundColor: '#f5f5f5',
          }}
        >
          <Typography variant="h6">My Profile</Typography>
        </AccordionSummary>

        <AccordionDetails>
          <Stack spacing={2} alignItems="flex-start">
            <Box display="flex" alignItems="center" gap={2}>
              <Avatar sx={{ bgcolor: 'primary.main' }}>
                <Person />
              </Avatar>
              <Box>
                <Typography variant="subtitle1" fontWeight="bold">
                  {u.first_name} {u.last_name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  ID: {u.id}
                </Typography>
              </Box>
            </Box>

            <Box display="flex" alignItems="center" gap={1.5}>
              <Email color="action" />
              <Typography>{u.email}</Typography>
            </Box>

            <Box display="flex" alignItems="center" gap={1.5}>
              <Business color="action" />
              <Typography>{u.company_name}</Typography>
            </Box>

            <Box display="flex" alignItems="center" gap={1.5}>
              <Work color="action" />
              <Typography sx={{ textTransform: 'capitalize' }}>
                {u.role}
              </Typography>
            </Box>
          </Stack>
        </AccordionDetails>
      </Accordion>

      <Divider sx={{ my: 2 }} />

      <Typography variant="h5" gutterBottom sx={{ mb: 1 }}>
        Shift Calendar
      </Typography>
      <ShiftCalendar onNotification={showNotification} />

      {/* Snackbar for notifications */}
      {notification && (
        <Snackbar
          open={true}
          autoHideDuration={6000}
          onClose={handleNotificationClose}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert
            onClose={handleNotificationClose}
            severity={notification.severity}
            sx={{ width: '100%' }}
          >
            {notification.message}
          </Alert>
        </Snackbar>
      )}
    </Container>
  );
}
