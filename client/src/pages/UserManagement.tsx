import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Button,
  Box,
  Stack,
  Alert,
  Divider,
  TextField,
  MenuItem,
  Paper,
} from '@mui/material';
import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../helpers/session';

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  role: string;
  employment_type: string;
  company_id: string;
  created_at: string;
}
const ROLES = ['employee', 'team_leader', 'manager', 'admin'];

export default function ManageUsers() {
  const navigate = useNavigate();
  const u = getUser();

  const [invite, setInvite] = useState<{
    code: string;
    expiresAt: string;
  } | null>(null);
  const [inviteRole, setInviteRole] = useState<string>('employee');
  const [confirmedRole, setConfirmedRole] = useState<string>('');
  const [loadingInvite, setLoadingInvite] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  const [newRole, setNewRole] = useState<string>('');
  const [loadingRole, setLoadingRole] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!u) navigate('/', { replace: true });
    if (u?.role !== 'admin') navigate('/dashboard', { replace: true });
  }, [u, navigate]);

  useEffect(() => {
    if (u?.role === 'admin') {
      fetchEmployees();
    }
  }, [u?.role]);

  const fetchEmployees = async () => {
    try {
      const res = await axios.get(`${BACKEND_URL}/user/get-employees`, {
        params: {
          companyId: u!.company_id,
          userId: u!.id,
        },
      });
      setEmployees(res.data);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        console.error('Failed to fetch employees:', err.response?.data);
      } else {
        console.error('An unexpected error occurred:', err);
      }
    }
  };

  const genCode = async () => {
    setLoadingInvite(true);
    try {
      const res = await axios.post(`${BACKEND_URL}/auth/generate-code`, {
        userId: u!.id,
        role: inviteRole,
      });
      setInvite({ code: res.data.code, expiresAt: res.data.expiresAt });
    } catch (err: unknown) {
      setInvite(null);
      let errorMessage = 'Failed to generate code.';
      if (axios.isAxiosError(err) && err.response?.data?.error) {
        errorMessage = err.response.data.error;
      }
      alert(errorMessage);
    } finally {
      setLoadingInvite(false);
    }
  };

  const handleRoleChange = async () => {
    if (!selectedEmployee || !newRole) {
      alert('Please select both an employee and a role.');
      return;
    }

    setLoadingRole(true);
    setSuccessMessage(null);

    try {
      await axios.patch(`${BACKEND_URL}/user/${selectedEmployee}/change-role`, {
        role: newRole,
      });
      setSuccessMessage('Role updated successfully!');
      setSelectedEmployee('');
      setNewRole('');
      fetchEmployees();
    } catch (err: unknown) {
      let errorMessage = 'Failed to update role.';
      if (axios.isAxiosError(err) && err.response?.data?.error) {
        errorMessage = err.response.data.error;
      }
      alert(errorMessage);
    } finally {
      setLoadingRole(false);
    }
  };

  if (!u || u.role !== 'admin') return null;

  return (
    <Container sx={{ py: 6 }}>
      <Typography variant="h4" gutterBottom>
        Manage Users
      </Typography>

      <Paper elevation={2} sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Generate Invite Code
        </Typography>

        <Stack spacing={2}>
          <TextField
            select
            label="Role for New User"
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value)}
            fullWidth
          >
            {ROLES.map((role) => (
              <MenuItem key={role} value={role}>
                {role}
              </MenuItem>
            ))}
          </TextField>

          <Button
            variant="contained"
            onClick={() => {
              genCode();
              setConfirmedRole(inviteRole);
            }}
            disabled={loadingInvite}
            sx={{ alignSelf: 'flex-start' }}
          >
            {loadingInvite ? 'Generating…' : 'Generate Invite Code'}
          </Button>

          {invite && (
            <Alert severity="success">
              Invite Code: <b>{invite.code}</b> — Role: <b>{confirmedRole}</b> —
              Expires: {new Date(invite.expiresAt).toLocaleString()}
            </Alert>
          )}
        </Stack>
      </Paper>

      <Divider sx={{ my: 4 }} />

      <Paper elevation={2} sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Change Employee Role
        </Typography>

        <Stack spacing={2}>
          <TextField
            select
            label="Select Employee"
            value={selectedEmployee}
            onChange={(e) => setSelectedEmployee(e.target.value)}
            fullWidth
          >
            <MenuItem value="">
              <em>Select an employee</em>
            </MenuItem>
            {employees.map((employee) => (
              <MenuItem key={employee.id} value={employee.id}>
                <Box>
                  <Box>
                    {employee.first_name} {employee.last_name}
                  </Box>
                  <Box sx={{ fontSize: '0.875rem', color: 'text.secondary' }}>
                    Current: {employee.role}
                  </Box>
                </Box>
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label="New Role"
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            fullWidth
            disabled={!selectedEmployee}
          >
            <MenuItem value="">
              <em>Select a role</em>
            </MenuItem>
            {ROLES.map((role) => (
              <MenuItem key={role} value={role}>
                {role}
              </MenuItem>
            ))}
          </TextField>

          <Button
            variant="contained"
            onClick={handleRoleChange}
            disabled={loadingRole || !selectedEmployee || !newRole}
            sx={{ alignSelf: 'flex-start' }}
          >
            {loadingRole ? 'Updating…' : 'Update Role'}
          </Button>

          {successMessage && <Alert severity="success">{successMessage}</Alert>}
        </Stack>
      </Paper>
    </Container>
  );
}
