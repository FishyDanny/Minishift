import Container from '@mui/material/Container';
import {
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from '@mui/material';
import { ChevronLeft, ChevronRight } from '@mui/icons-material';
import { Typography } from '@mui/material';
import React, { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import { Snackbar, Alert } from '@mui/material';
import axios from 'axios';
import { BACKEND_URL } from '../../config';
import { getUser } from '../../helpers/session';

export default function AssignShift() {
  class Shift {
    start_time: string;
    end_time: string;
    role: Role;
    rosterId: number;
    creatorId: string;
    companyId: string;
    shiftId: number | null;
    assigned?: string | null;
    constructor(
      start_time: string,
      end_time: string,
      role: Role,
      rosterId: number,
      creatorId: string,
      companyId: string,
      shiftId?: number | null,
      assigned: string | null = null,
    ) {
      this.start_time = start_time;
      this.end_time = end_time;
      this.role = role;
      this.rosterId = rosterId;
      this.creatorId = creatorId;
      this.companyId = companyId;
      this.shiftId = shiftId ?? null;
      this.assigned = assigned;
    }
  }

  interface Roster {
    id: number;
    roster_name: string;
    date: string;
    shifts: [];
    assigned: string | null;
  }

  interface Profile {
    company_id: string;
    created_at: string;
    employment_type: string;
    first_name: string;
    id: string;
    last_name: string;
    role: string;
  }

  interface Option {
    label: string;
    value: string | number;
  }

  enum Role {
    // eslint-disable-next-line no-unused-vars
    TeamLeader = 'team_leader',
    // eslint-disable-next-line no-unused-vars
    TeamMember = 'employee',
  }

  const currentDate = new Date();
  const rosterMap = new Map();
  const [date, changeDate] = useState(currentDate.toDateString());
  const [roster, addRoster] = useState(rosterMap);
  const [isRosterOpen, rosterOpen] = useState(false);
  const [isShiftOpen, shiftOpen] = useState(false);
  const [assignShift, setAssignShift] = useState('');
  const [shiftStart, setShiftStart] = useState('');
  const [shiftEnd, setShiftEnd] = useState('');
  const [shiftRoster, setShiftRoster] = useState(-1);
  const [role, setRole] = useState(Role.TeamMember);
  const [isAssignShift, assignOpen] = useState(false);
  const [options, setOptions] = useState<Option[]>([]);
  const [assignWorker, setWorker] = useState('');
  const [workerName, setWorkerName] = useState('');
  const [msg, setMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const user = getUser();

  // Some backend to get shifts from roster --> get roster info from date and then from there go crazy.
  function dateTomorrow(date: string) {
    const newDate = new Date(date);
    newDate.setDate(newDate.getDate() + 1);
    return newDate.toDateString();
  }

  function dateYesterday(date: string) {
    const newDate = new Date(date);
    newDate.setDate(newDate.getDate() - 1);
    return newDate.toDateString();
  }

  async function getValidUsers(role: string) {
    const users = await axios.get(`${BACKEND_URL}/auth/getAssignableUsers`, {
      params: { role: role, companyId: user?.company_id },
      headers: { 'x-employee-id': user?.id },
    });
    const validUsers = users.data.data;

    const assignArray: Option[] = [];

    validUsers.map((value: Profile) => {
      const name = `${value.first_name} ${value.last_name}`;
      assignArray.push({ label: name, value: value.id });
    });

    setOptions(assignArray);
  }
  // Changes DOM everytime date is changed and gets roster data from DB using date then changes roster state.
  useEffect(() => {
    const changeRoster = async () => {
      if (!user) {
        setMsg({ type: 'error', text: 'User not found. Please log in again.' });
        return;
      }

      const rosterRes = await axios.get(`${BACKEND_URL}/rosters/my-roster`, {
        params: { date: date, companyId: user.company_id },
        headers: { 'x-employee-id': user.id },
      });
      const res = rosterRes.data.data;
      const tempMap = new Map();

      await Promise.all(
        res.map(async (data: Roster, index: number) => {
          const dataArray: Shift[] = await Promise.all(
            data.shifts.map(async (id: number) => {
              const resData = await axios.get(
                `${BACKEND_URL}/shifts/shift-id/${id}`,
                { headers: { 'x-employee-id': user.id } },
              );

              const shiftData = resData.data.data;

              const start = new Date(shiftData.time_start);
              const end = new Date(shiftData.time_end);
              const readableStart = start.toTimeString().slice(0, 5);
              const readableEnd = end.toTimeString().slice(0, 5);

              if (shiftData.employee_id) {
                const name = await axios.post(
                  `${BACKEND_URL}/auth/profile`,
                  { userId: shiftData.employee_id },
                  { headers: { 'x-employee-id': user.id } },
                );
                const nameData = name.data;
                const assignedUser = `${nameData.first_name} ${nameData.last_name}`;

                return new Shift(
                  readableStart,
                  readableEnd,
                  shiftData.role_tag,
                  shiftData.roster_id,
                  shiftData.created_by,
                  shiftData.company_id,
                  id,
                  assignedUser,
                );
              } else {
                const assignedUser = 'Unassigned';
                const readableStart = start.toTimeString().slice(0, 5);
                const readableEnd = end.toTimeString().slice(0, 5);

                return new Shift(
                  readableStart,
                  readableEnd,
                  shiftData.role_tag,
                  shiftData.roster_id,
                  shiftData.created_by,
                  shiftData.company_id,
                  id,
                  assignedUser,
                );
              }
            }),
          );

          tempMap.set(data.id, {
            shifts: dataArray,
            rosterName: data.roster_name,
            rosterIndex: index,
          });
        }),
      );

      addRoster(tempMap);
    };
    changeRoster();
  }, [date]);

  const handleRosterSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formName = form.elements.namedItem('rostertype') as HTMLInputElement;
    setMsg(null);

    const newRoster = {
      date: date as string,
      rosterName: formName.value as string,
      shifts: [] as string[],
      assigned: null,
      companyId: user?.company_id as string,
      createdBy: user?.id as string,
    };

    try {
      if (!user) {
        setMsg({ type: 'error', text: 'User not found. Please log in again.' });
        return;
      }

      const rosterRes = await axios.post(
        `${BACKEND_URL}/rosters/my-roster`,
        newRoster,
        { headers: { 'x-employee-id': user.id } },
      );
      const tempMap = new Map(roster);
      tempMap.set(rosterRes.data.data.id, {
        shifts: [],
        rosterName: rosterRes.data.data.roster_name,
      });
      addRoster(tempMap);
    } catch (err: unknown) {
      let errorMessage = 'Roster send failed';
      if (axios.isAxiosError(err) && err.response?.data?.error) {
        errorMessage = err.response.data.error;
      }

      setMsg({
        type: 'error',
        text: errorMessage,
      });
    } finally {
      rosterOpen(false);
    }
  };

  const handleShiftSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!user) {
      setMsg({ type: 'error', text: 'User not found. Please log in again.' });
      return;
    }

    const tempMap = new Map(roster);

    const localMidnight = new Date(`${date} 00:00:00`);

    const dateString =
      localMidnight.getFullYear() +
      '-' +
      String(localMidnight.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(localMidnight.getDate()).padStart(2, '0');

    const startTimestamp = new Date(
      `${dateString}T${shiftStart}:00`,
    ).toISOString();
    const endTimestamp = new Date(`${dateString}T${shiftEnd}:00`).toISOString();

    const newShift = new Shift(
      startTimestamp,
      endTimestamp,
      role,
      shiftRoster,
      user.id,
      user.company_id ?? '',
    );
    // Create the shift in the backend.
    try {
      const res = await axios.post(`${BACKEND_URL}/shifts/create`, newShift, {
        headers: { 'x-employee-id': user.id },
      });
      const ids = {
        shiftId: res.data.data.id,
        rosterId: res.data.data.roster_id,
      };
      await axios.patch(`${BACKEND_URL}/rosters/my-roster`, ids, {
        headers: { 'x-employee-id': user.id },
      });
      const displayShift = new Shift(
        shiftStart,
        shiftEnd,
        role,
        shiftRoster,
        user.id,
        user.company_id ?? '',
        res.data.data.id,
        'Unassigned',
      );
      // Store it in new object - then push that to the roster front-end map.
      tempMap.get(shiftRoster).shifts.push(displayShift);
    } catch (err: unknown) {
      let errorMessage = 'Shift send failed';

      if (axios.isAxiosError(err) && err.response?.data?.error) {
        errorMessage = err.response.data.error;
      }

      setMsg({
        type: 'error',
        text: errorMessage,
      });
      addRoster(tempMap);
    } finally {
      shiftOpen(false);
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    if (!user) {
      setMsg({ type: 'error', text: 'User not found. Please log in again.' });
      return;
    }

    e.preventDefault();
    const ids = { shiftId: assignShift, employeeId: assignWorker };

    try {
      const userAssigned = await axios.patch(
        `${BACKEND_URL}/shifts/assignShift`,
        ids,
        { headers: { 'x-employee-id': user.id } },
      );
      const tempMap = new Map(roster);
      const userData = userAssigned.data.data;

      const newRoster = tempMap.get(userData.roster_id);

      if (newRoster) {
        const shift = newRoster.shifts.find(
          (s: { shiftId: string }) => s.shiftId == userData.id,
        );

        if (shift) {
          shift.assigned = workerName;
        }
      }

      addRoster(new Map(tempMap));
    } catch (err: unknown) {
      let errorMessage = 'Shift assign failed';

      if (axios.isAxiosError(err) && err.response?.data?.error) {
        errorMessage = err.response.data.error;
      }

      setMsg({
        type: 'error',
        text: errorMessage,
      });
    } finally {
      assignOpen(false);
    }
  };

  return (
    <Container>
      <Snackbar
        open={!!msg}
        autoHideDuration={4000}
        onClose={() => setMsg(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        {msg ? (
          <Alert
            onClose={() => setMsg(null)}
            severity={msg.type}
            variant="filled"
            sx={{ width: '100%' }}
          >
            {msg.text}
          </Alert>
        ) : undefined}
      </Snackbar>

      <Box
        sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}
      >
        <Typography sx={{ marginTop: 1 }} variant="h4">
          <IconButton
            onClick={() => changeDate(dateYesterday(date))}
            color="primary"
          >
            {' '}
            <ChevronLeft />{' '}
          </IconButton>
          {date}
          <IconButton
            color="primary"
            onClick={() => changeDate(dateTomorrow(date))}
          >
            {' '}
            <ChevronRight />{' '}
          </IconButton>
        </Typography>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-evenly' }}>
        <Button
          sx={{
            color: 'secondary.contrastText',
            backgroundColor: 'secondary.main',
            marginTop: '1vh',
          }}
          onClick={() => rosterOpen(true)}
        >
          {' '}
          Add Roster{' '}
        </Button>
        <Dialog open={isRosterOpen} onClose={() => rosterOpen(false)}>
          <DialogTitle
            sx={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            {' '}
            Create Roster{' '}
          </DialogTitle>
          <DialogContent>
            <Box
              component="form"
              onSubmit={handleRosterSubmit}
              sx={{ display: 'flex', flexDirection: 'column', gap: '1vh' }}
            >
              <TextField id="rostertype" name="name" label="Roster Name" />
              <Button type="submit" variant="contained">
                {' '}
                Submit{' '}
              </Button>
            </Box>
          </DialogContent>
        </Dialog>
      </Box>

      <Container
        sx={{
          marginTop: '2vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '2vh',
        }}
      >
        {Array.from(roster.entries()).map(([key, value], index) => (
          <Box
            key={index}
            sx={{
              margin: 1,
              fontWeight: 'bold',
              backgroundColor: '#F8F8F8',
              boxShadow: 3,
              borderRadius: 3,
              width: '50vw',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1vh',
              padding: 2,
            }}
          >
            <Typography
              variant="h4"
              sx={{
                color: 'black',
                paddingTop: '1vh',
                display: 'flex',
                justifyContent: 'center',
              }}
            >
              {' '}
              {value.rosterName}{' '}
            </Typography>
            <Button
              data-rostername={key}
              onClick={(e) => {
                setShiftRoster(Number(e.currentTarget.dataset.rostername) || 0);
                shiftOpen(true);
              }}
              sx={{
                backgroundColor: 'info.main',
                color: 'primary.contrastText',
                gap: '3vh',
              }}
            >
              {' '}
              Create Shift{' '}
            </Button>
            <Dialog open={isShiftOpen} onClose={() => shiftOpen(false)}>
              <DialogTitle sx={{ display: 'flex', justifyContent: 'center' }}>
                {' '}
                Create Shift{' '}
              </DialogTitle>
              <DialogContent>
                <Box
                  component="form"
                  onSubmit={(e) => {
                    handleShiftSubmit(e);
                  }}
                  sx={{ display: 'flex', flexDirection: 'column', gap: '3vh' }}
                >
                  <Box gap={2} sx={{ display: 'flex', flexDirection: 'row' }}>
                    <TextField
                      fullWidth
                      label="Start Time"
                      type="time"
                      name="start-time"
                      value={shiftStart}
                      onChange={(e) => setShiftStart(e.target.value)}
                      sx={{ px: 1 }}
                    >
                      {' '}
                    </TextField>
                    <TextField
                      fullWidth
                      label="End Time"
                      type="time"
                      name="end-time"
                      value={shiftEnd}
                      onChange={(e) => setShiftEnd(e.target.value)}
                      sx={{ px: 1 }}
                    ></TextField>
                  </Box>
                  <Box>
                    <FormControl fullWidth sx={{ px: 1 }}>
                      <InputLabel id="role-label" /> Role
                      <Select
                        labelId="role"
                        id="role"
                        value={role}
                        label="Role"
                        onChange={(e) => setRole(e.target.value as Role)}
                      >
                        <MenuItem value={Role.TeamLeader}>Team Leader</MenuItem>
                        <MenuItem value={Role.TeamMember}>Team Member</MenuItem>
                      </Select>
                    </FormControl>
                  </Box>
                  <Button type="submit" variant="contained">
                    {' '}
                    Submit{' '}
                  </Button>
                </Box>
              </DialogContent>
            </Dialog>

            <Dialog open={isAssignShift} onClose={() => assignOpen(false)}>
              <DialogTitle sx={{ display: 'flex', justifyContent: 'center' }}>
                {' '}
                Assign Shift{' '}
              </DialogTitle>
              <DialogContent sx={{ width: '20vw' }}>
                <Box
                  component="form"
                  onSubmit={(e) => {
                    handleAssignSubmit(e);
                  }}
                >
                  <FormControl fullWidth>
                    <InputLabel id="assign-label" /> Assign Worker
                    <Select
                      labelId="assign"
                      id="assign"
                      value={assignWorker}
                      sx={{ width: '15vw', display: 'flex' }}
                      label="assign"
                      onChange={(e) => {
                        const selected = options.find(
                          (opt) => opt.value === e.target.value,
                        );
                        if (selected) {
                          setWorkerName(selected.label);
                          setWorker(selected.value.toString());
                        }
                      }}
                    >
                      {options.map((worker: Option, index) => (
                        <MenuItem key={index} value={worker.value}>
                          {worker.label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <Button
                    sx={{ marginTop: '2vh' }}
                    type="submit"
                    variant="contained"
                  >
                    {' '}
                    Submit{' '}
                  </Button>
                </Box>
              </DialogContent>
            </Dialog>

            {value?.shifts?.map((item: Shift, index: number) => (
              <Button
                key={index}
                data-shiftid={item.shiftId}
                data-role={item.role}
                onClick={(e) => {
                  getValidUsers(e.currentTarget.dataset.role ?? '');
                  setAssignShift(e.currentTarget.dataset.shiftid ?? '');
                  assignOpen(true);
                }}
                sx={{
                  border: 'solid 0.1vw transparent',
                  backgroundColor:
                    item.assigned === 'Unassigned'
                      ? 'warning.light'
                      : 'success.light',
                  borderRadius: '1vh',
                  alignItems: 'center',
                  width: '45vw',
                  minHeight: '8vh',
                  padding: '1.5vh 2vw',
                  overflowY: 'auto',
                  marginBottom: '1vh',
                  display: 'flex',
                  gap: '2vw',
                  colour: 'black',
                }}
              >
                <Typography
                  variant="subtitle1"
                  component="span"
                  sx={{ fontWeight: 'bold', color: 'black' }}
                >
                  {item.role === Role.TeamLeader ? 'TL' : 'TM'}:
                </Typography>
                <Typography
                  variant="body1"
                  component="span"
                  sx={{ fontWeight: 'bold', color: 'black' }}
                >
                  {item.start_time} - {item.end_time}
                </Typography>

                <Typography
                  variant="body1"
                  component="span"
                  sx={{
                    fontWeight: 600,
                    color:
                      item.assigned === 'Unassigned'
                        ? 'error.dark'
                        : 'success.dark',
                  }}
                >
                  <b> {item.assigned ?? 'Unassigned'} </b>{' '}
                </Typography>
              </Button>
            ))}
          </Box>
        ))}
      </Container>
    </Container>
  );
}
