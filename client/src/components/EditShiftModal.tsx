import { useState, useEffect } from 'react';
import {
  Modal,
  Box,
  Typography,
  TextField,
  Button,
  Stack,
  IconButton,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { Close } from '@mui/icons-material';

type Shift = {
  id: string;
  employee_id: string;
  company_id: string;
  time_start: string;
  time_end: string;
  location: string;
  role_tag: string;
  status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  created_at: string;
  employee?: {
    first_name: string;
    last_name: string;
  };
};

type Employee = {
  id: string;
  first_name: string;
  last_name: string;
};

interface EditShiftModalProps {
  open: boolean;
  shift: Shift | null;
  onClose: () => void;
  onSave: (
    shiftId: string,
    updatedData: {
      time_start: string;
      time_end: string;
      location: string;
      role_tag: string;
      status: string;
      employee_id: string | null;
    },
  ) => void;
  employees?: Employee[];
  showEmployeeDropdown?: boolean;
}

export default function EditShiftModal({
  open,
  shift,
  onClose,
  onSave,
  employees = [],
  showEmployeeDropdown = false,
}: EditShiftModalProps) {
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [formData, setFormData] = useState({
    time_start: '',
    time_end: '',
    location: '',
    role_tag: '',
    status: 'scheduled' as 'scheduled' | 'active' | 'completed',
    employee_id: '' as string | null,
  });

  // Sort employees alphabetically
  const sortedEmployees = [...employees].sort((a, b) => {
    const nameA = `${a.first_name} ${a.last_name}`.toLowerCase();
    const nameB = `${b.first_name} ${b.last_name}`.toLowerCase();
    return nameA.localeCompare(nameB);
  });

  // Initialize form data when shift changes
  useEffect(() => {
    if (shift) {
      const startDate = new Date(shift.time_start);
      const endDate = new Date(shift.time_end);

      setFormData({
        time_start: startDate.toISOString().slice(0, 16),
        time_end: endDate.toISOString().slice(0, 16),
        location: shift.location,
        role_tag: shift.role_tag,
        status: shift.status === 'cancelled' ? 'scheduled' : shift.status,
        employee_id: shift.employee_id || null,
      });
    }
  }, [shift]);

  const handleChange = (field: string, value: string | null) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = () => {
    // Show confirmation dialog if employee is being unassigned
    const isUnassigning =
      shift?.employee &&
      shift.employee.first_name !== 'Unassigned' &&
      !formData.employee_id;

    if (isUnassigning) {
      setShowConfirmation(true);
    } else {
      confirmSave();
    }
  };

  const confirmSave = () => {
    if (shift) {
      onSave(shift.id, formData);
      setShowConfirmation(false);
      onClose();
    }
  };

  const handleCancel = () => {
    setShowConfirmation(false);
    onClose();
  };

  if (!shift) return null;

  return (
    <>
      <Modal open={open} onClose={onClose} aria-labelledby="edit-shift-modal">
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: { xs: '90%', sm: 600 },
            bgcolor: 'background.paper',
            boxShadow: 24,
            borderRadius: 2,
            p: 3,
            maxHeight: '90vh',
            overflowY: 'auto',
          }}
        >
          <IconButton
            onClick={onClose}
            sx={{
              position: 'absolute',
              top: 8,
              right: 8,
              color: 'grey.500',
            }}
          >
            <Close />
          </IconButton>

          <Typography
            variant="h5"
            component="h2"
            gutterBottom
            fontWeight="bold"
          >
            Edit Shift
          </Typography>

          <Stack spacing={3} sx={{ mt: 3 }}>
            {/* Start Time */}
            <TextField
              fullWidth
              label="Start Time"
              type="datetime-local"
              value={formData.time_start}
              onChange={(e) => handleChange('time_start', e.target.value)}
              InputLabelProps={{
                shrink: true,
              }}
            />

            {/* End Time */}
            <TextField
              fullWidth
              label="End Time"
              type="datetime-local"
              value={formData.time_end}
              onChange={(e) => handleChange('time_end', e.target.value)}
              InputLabelProps={{
                shrink: true,
              }}
            />

            {/* Location */}
            <TextField
              fullWidth
              label="Location"
              value={formData.location}
              onChange={(e) => handleChange('location', e.target.value)}
            />

            {/* Role */}
            <FormControl fullWidth>
              <InputLabel>Role</InputLabel>
              <Select
                value={formData.role_tag}
                label="Role"
                onChange={(e) => handleChange('role_tag', e.target.value)}
              >
                <MenuItem value="employee">Employee</MenuItem>
                <MenuItem value="team_leader">Team Leader</MenuItem>
                <MenuItem value="manager">Manager</MenuItem>
                <MenuItem value="admin">Admin</MenuItem>
              </Select>
            </FormControl>

            {/* Status */}
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={formData.status}
                label="Status"
                onChange={(e) => handleChange('status', e.target.value)}
              >
                <MenuItem value="scheduled">Scheduled</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="completed">Completed</MenuItem>
              </Select>
            </FormControl>

            {/* Employee Assignment (if enabled) */}
            {showEmployeeDropdown && (
              <FormControl fullWidth>
                <InputLabel>Assign Employee</InputLabel>
                <Select
                  value={formData.employee_id || ''}
                  label="Assign Employee"
                  onChange={(e) =>
                    handleChange(
                      'employee_id',
                      e.target.value === '' ? null : e.target.value,
                    )
                  }
                >
                  <MenuItem value="">
                    <em>Unassign (No Employee)</em>
                  </MenuItem>
                  {sortedEmployees.map((employee) => (
                    <MenuItem key={employee.id} value={employee.id}>
                      {employee.first_name} {employee.last_name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}

            {/* Current Employee Warning */}
            {!showEmployeeDropdown &&
              shift.employee &&
              shift.employee.first_name !== 'Unassigned' && (
                <Box
                  sx={{
                    bgcolor: 'warning.light',
                    color: 'warning.dark',
                    p: 2,
                    borderRadius: 1,
                  }}
                >
                  <Typography variant="body2" fontWeight="medium">
                    Note: The current employee ({shift.employee.first_name}{' '}
                    {shift.employee.last_name}) will be unassigned from this
                    shift when you save changes.
                  </Typography>
                </Box>
              )}

            {/* Action Buttons */}
            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Button variant="outlined" onClick={handleCancel}>
                Cancel
              </Button>
              <Button
                variant="contained"
                onClick={handleSubmit}
                sx={{
                  bgcolor: 'purple',
                  '&:hover': {
                    bgcolor: 'darkviolet',
                  },
                }}
              >
                Save Changes
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Modal>

      {/* Confirmation Dialog */}
      <Dialog
        open={showConfirmation}
        onClose={() => setShowConfirmation(false)}
      >
        <DialogTitle>Confirm Unassignment</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to update this shift? The current employee (
            {shift.employee?.first_name} {shift.employee?.last_name}) will be
            unassigned.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowConfirmation(false)} color="inherit">
            Cancel
          </Button>
          <Button
            onClick={confirmSave}
            variant="contained"
            sx={{
              bgcolor: 'purple',
              '&:hover': {
                bgcolor: 'darkviolet',
              },
            }}
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
