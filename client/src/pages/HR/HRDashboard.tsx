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
import { listViolations } from '../../api/hr.api';
import PolicyManager from './PolicyManager';
import EmployeeProfile from './EmployeeProfile';
import type { Violation, Employee } from '@shared/types';

interface TabPanelProps {
  active: number;
  index: number;
  children: React.ReactNode;
}
const TabPanel = ({ active, index, children }: TabPanelProps) => (
  <Box hidden={active !== index} sx={{ pt: 3 }}>
    {active === index && children}
  </Box>
);

const SEV_COLOR: Record<string, 'error' | 'warning' | 'success'> = {
  high: 'error',
  medium: 'warning',
  low: 'success',
};

export default function HRDashboard() {
  const user = getUser();
  const isManager = user?.role === Role.Manager || user?.role === Role.Admin;
  const [tab, setTab] = useState(0);
  const [violations, setViolations] = useState<Violation[]>([]);
  const [loadingV, setLoadingV] = useState(true);
  const [vErr, setVErr] = useState<string | null>(null);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loadingE, setLoadingE] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);

  const loadViolations = async () => {
    setLoadingV(true);
    setVErr(null);
    try {
      setViolations(await listViolations());
    } catch (e) {
      setVErr(e instanceof Error ? e.message : 'Failed to load violations');
    } finally {
      setLoadingV(false);
    }
  };

  const loadEmployees = async () => {
    setLoadingE(true);
    try {
      const res = await axios.get(`${BACKEND_URL}/user/get-employees`, {
        headers: { 'x-employee-id': user?.id },
      });
      // Endpoint returns Employee[] directly (no envelope).
      setEmployees(Array.isArray(res.data) ? res.data : (res.data?.data ?? []));
    } catch (e) {
      setVErr(e instanceof Error ? e.message : 'Failed to load employees');
    } finally {
      setLoadingE(false);
    }
  };

  useEffect(() => {
    if (isManager) loadViolations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tab === 2 && employees.length === 0) loadEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  if (!isManager) {
    return (
      <Container sx={{ mt: 4 }}>
        <Alert severity="info">
          HR management is available to managers and admins on the Pro plan.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 6 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        HR
      </Typography>
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab label="Violations" />
          <Tab label="Policies" />
          <Tab label="Employees" />
        </Tabs>
      </Box>

      {/* Violations */}
      <TabPanel active={tab} index={0}>
        {vErr && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {vErr}
          </Alert>
        )}
        {loadingV ? (
          <CircularProgress />
        ) : violations.length === 0 ? (
          <Card variant="outlined">
            <CardContent>
              <Typography color="text.secondary">
                No compliance violations in the last 30–60 days. The feed checks
                every roster against your configured limits: the daily cap, the
                rest period between shifts, and the monthly ceiling.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <Stack spacing={1}>
            {violations.map((v) => (
              <Card key={v.id} variant="outlined">
                <CardContent>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <Box>
                      <Typography variant="subtitle2">{v.title}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {v.detail}
                      </Typography>
                    </Box>
                    <Stack direction="row" spacing={1}>
                      <Chip size="small" label={v.source} />
                      <Chip
                        size="small"
                        color={SEV_COLOR[v.severity] ?? 'default'}
                        label={v.severity}
                      />
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
      </TabPanel>

      {/* Policies */}
      <TabPanel active={tab} index={1}>
        <PolicyManager />
      </TabPanel>

      {/* Employees → profile detail */}
      <TabPanel active={tab} index={2}>
        {selected ? (
          <Box>
            <Button
              startIcon={<ArrowBackIcon />}
              sx={{ mb: 2 }}
              onClick={() => setSelected(null)}
            >
              Back to list
            </Button>
            <EmployeeProfile profileId={selected} />
          </Box>
        ) : (
          <>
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
                          secondary={`${e.role} · ${e.employment_type}`}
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
    </Container>
  );
}
