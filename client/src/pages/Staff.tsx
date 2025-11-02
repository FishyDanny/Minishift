import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Box,
  Typography,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Select,
  MenuItem,
  Button,
  Paper,
  Snackbar,
  Alert,
  Stack,
} from '@mui/material';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';

interface StaffMember {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role: string;
  employment_type: string;
}

export default function Staff() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ open: boolean; message: string }>({
    open: false,
    message: '',
  });

  const u = getUser();

  const fetchStaff = async () => {
    if (!u) return;
    try {
      const res = await axios.get(`${BACKEND_URL}/users/staff`, {
        params: { userId: u.id },
      });
      setStaff(res.data);
    } catch (err) {
      console.error('Failed to fetch staff', err);
    } finally {
      setLoading(false);
    }
  };

  const updateRole = async (staffId: string, newRole: string) => {
    if (!u) return;
    try {
      await axios.put(`${BACKEND_URL}/users/staff/role`, {
        adminId: u.id,
        staffId,
        newRole,
      });
      setStaff((prev) =>
        prev.map((s) => (s.id === staffId ? { ...s, role: newRole } : s)),
      );
      setToast({ open: true, message: '✅ Staff role updated' });
    } catch (err) {
      console.error('Failed to update role', err);
      setToast({ open: true, message: '❌ Failed to update role' });
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  if (loading)
    return (
      <Box display="flex" justifyContent="center" mt={5}>
        <CircularProgress />
      </Box>
    );

  return (
    <Paper
      sx={{
        p: 4,
        mt: 4,
        borderRadius: 3,
        boxShadow: '0px 4px 12px rgba(0,0,0,0.1)',
      }}
    >
      <Typography variant="h5" fontWeight="bold" gutterBottom>
        Staff Management
      </Typography>

      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Email</TableCell>
            <TableCell>Employment Type</TableCell>
            <TableCell>Role</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {staff.map((s) => {
            const isSelf = u?.id === s.id;
            return (
              <TableRow key={s.id}>
                <TableCell>
                  {s.first_name} {s.last_name}
                </TableCell>
                <TableCell>{s.email}</TableCell>
                <TableCell>{s.employment_type}</TableCell>
                <TableCell>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Select
                      size="small"
                      value={s.role}
                      disabled={isSelf}
                      onChange={(e) =>
                        setStaff((prev) =>
                          prev.map((p) =>
                            p.id === s.id ? { ...p, role: e.target.value } : p,
                          ),
                        )
                      }
                      sx={{ minWidth: 150 }}
                    >
                      <MenuItem value="employee">Employee</MenuItem>
                      <MenuItem value="team_leader">Team Leader</MenuItem>
                      <MenuItem value="manager">Manager</MenuItem>
                      <MenuItem value="admin" disabled>
                        Admin
                      </MenuItem>
                    </Select>

                    <Button
                      variant="contained"
                      size="small"
                      disabled={isSelf}
                      onClick={() => updateRole(s.id, s.role)}
                      sx={{
                        textTransform: 'none',
                        borderRadius: 4,
                        bgcolor: 'primary.main',
                      }}
                    >
                      Update
                    </Button>
                  </Stack>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {/* Toast notification */}
      <Snackbar
        open={toast.open}
        autoHideDuration={3000}
        onClose={() => setToast({ open: false, message: '' })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setToast({ open: false, message: '' })}
          severity={toast.message.startsWith('✅') ? 'success' : 'error'}
          sx={{ width: '100%' }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </Paper>
  );
}
