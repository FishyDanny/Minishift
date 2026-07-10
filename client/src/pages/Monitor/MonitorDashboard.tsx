import { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Tabs,
  Tab,
  Card,
  CardContent,
  Stack,
  Chip,
  CircularProgress,
  Alert,
  List,
  ListItemButton,
  ListItemText,
  Divider,
  Button,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import axios from 'axios';
import { BACKEND_URL } from '../../config';
import { getUser } from '../../utils/sessionUtils';
import { Role } from '@shared/types/user.types';
import { getDashboard } from '../../api/monitor.api';
import BlocklistManager from './BlocklistManager';
import ConsentRoster from './ConsentRoster';
import type { MonitorDashboard as DashData, Employee } from '@shared/types';

const TabPanel = ({
  active,
  index,
  children,
}: {
  active: number;
  index: number;
  children: React.ReactNode;
}) => (
  <Box hidden={active !== index} sx={{ pt: 3 }}>
    {active === index && children}
  </Box>
);

const SEV_COLOR: Record<string, 'success' | 'warning' | 'error'> = {
  low: 'success',
  medium: 'warning',
  high: 'error',
};

export default function MonitorDashboard() {
  const user = getUser();
  const isManager = user?.role === Role.Manager || user?.role === Role.Admin;
  const [tab, setTab] = useState(0);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loadingE, setLoadingE] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [dash, setDash] = useState<DashData | null>(null);
  const [loadingD, setLoadingD] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadEmployees = async () => {
    setLoadingE(true);
    try {
      const res = await axios.get(`${BACKEND_URL}/user/get-employees`, {
        headers: { 'x-employee-id': user?.id },
      });
      setEmployees(Array.isArray(res.data) ? res.data : (res.data?.data ?? []));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load employees');
    } finally {
      setLoadingE(false);
    }
  };

  const loadDash = async (profileId: string) => {
    setLoadingD(true);
    setError(null);
    try {
      setDash(await getDashboard(profileId));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load dashboard');
    } finally {
      setLoadingD(false);
    }
  };

  useEffect(() => {
    if (isManager) loadEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selected) loadDash(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  if (!isManager) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="info">
          Monitor is a Premium feature for managers and admins.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 6 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Monitor — remote-staff activity
      </Typography>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab label="Activity" />
          <Tab label="Blocklist" />
          <Tab label="Consent" />
        </Tabs>
      </Box>

      {/* Activity */}
      <TabPanel active={tab} index={0}>
        {selected ? (
          <Box>
            <Button
              startIcon={<ArrowBackIcon />}
              sx={{ mb: 2 }}
              onClick={() => setSelected(null)}
            >
              Back to staff
            </Button>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            {loadingD ? (
              <CircularProgress />
            ) : (
              dash && (
                <Stack spacing={2}>
                  <Typography variant="subtitle1">
                    {dash.first_name} {dash.last_name}
                  </Typography>
                  {dash.productivity && (
                    <Card variant="outlined">
                      <CardContent>
                        <Stack direction="row" spacing={2} alignItems="center">
                          <Typography variant="h4">
                            {dash.productivity.score ?? '—'}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            productivity score ·{' '}
                            {Math.round(dash.productivity.active_ms / 60000)}m
                            active ·{' '}
                            {Math.round(dash.productivity.idle_ms / 60000)}m
                            idle · {dash.productivity.flagged_count} flagged
                          </Typography>
                        </Stack>
                      </CardContent>
                    </Card>
                  )}
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="subtitle2" sx={{ mb: 1 }}>
                        Recent activity ({dash.recent_activity.length})
                      </Typography>
                      {dash.recent_activity.length === 0 ? (
                        <Typography color="text.secondary" variant="body2">
                          None captured.
                        </Typography>
                      ) : (
                        <List dense>
                          {dash.recent_activity.slice(0, 25).map((a) => (
                            <div key={a.id}>
                              <ListItemButton>
                                <ListItemText
                                  primary={
                                    a.active_window_title ?? a.active_url ?? '—'
                                  }
                                  secondary={`${new Date(a.ts).toLocaleString()} · ${Math.round(a.duration_ms / 1000)}s · shift ${a.shift_id ?? '—'}`}
                                />
                              </ListItemButton>
                              <Divider />
                            </div>
                          ))}
                        </List>
                      )}
                    </CardContent>
                  </Card>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="subtitle2" sx={{ mb: 1 }}>
                        Flagged sites ({dash.flagged.length})
                      </Typography>
                      {dash.flagged.length === 0 ? (
                        <Typography color="text.secondary" variant="body2">
                          None flagged.
                        </Typography>
                      ) : (
                        <Stack spacing={0.5}>
                          {dash.flagged.map((f) => (
                            <Stack
                              key={f.id}
                              direction="row"
                              spacing={1}
                              alignItems="center"
                            >
                              <Chip
                                size="small"
                                color={SEV_COLOR[f.severity] ?? 'default'}
                                label={f.severity}
                              />
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                {new Date(f.ts).toLocaleString()}
                              </Typography>
                            </Stack>
                          ))}
                        </Stack>
                      )}
                    </CardContent>
                  </Card>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="subtitle2" sx={{ mb: 1 }}>
                        Screenshots ({dash.screenshots.length})
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Storage layer TBD — metadata only. Auto-purged at
                        retention.
                      </Typography>
                    </CardContent>
                  </Card>
                </Stack>
              )
            )}
          </Box>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Select a staff member. Only consented staff show captured data,
              bounded to their shifts.
            </Typography>
            {loadingE ? (
              <CircularProgress />
            ) : (
              <Card variant="outlined">
                <List>
                  {employees.map((e, i) => (
                    <div key={e.id}>
                      <ListItemButton onClick={() => setSelected(e.id)}>
                        <ListItemText
                          primary={`${e.first_name} ${e.last_name}`}
                          secondary={`${e.role}`}
                        />
                        <Chip size="small" label="View" />
                      </ListItemButton>
                      {i < employees.length - 1 && <Divider />}
                    </div>
                  ))}
                </List>
              </Card>
            )}
          </>
        )}
      </TabPanel>

      <TabPanel active={tab} index={1}>
        <BlocklistManager />
      </TabPanel>
      <TabPanel active={tab} index={2}>
        <ConsentRoster />
      </TabPanel>
    </Container>
  );
}
