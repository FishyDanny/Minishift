import { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Alert,
  Stack,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TextField,
  Button,
} from '@mui/material';
import { getUser } from '../../utils/sessionUtils';
import { Role } from '@shared/types/user.types';
import { getConsentRoster, updateRetention } from '../../api/monitor.api';
import type {
  ConsentRosterRow,
  MonitorRetentionSettings,
} from '@shared/types/monitor.types';

export default function ConsentRoster() {
  const user = getUser();
  const isAdmin = user?.role === Role.Admin;
  const [roster, setRoster] = useState<ConsentRosterRow[]>([]);
  const [retention, setRetention] = useState<MonitorRetentionSettings | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actDays, setActDays] = useState(90);
  const [shotDays, setShotDays] = useState(14);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await getConsentRoster();
      setRoster(r.roster);
      setRetention(r.retention);
      setActDays(r.retention.activity_retention_days);
      setShotDays(r.retention.screenshot_retention_days);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveRetention = async () => {
    try {
      const r = await updateRetention({
        activity_retention_days: actDays,
        screenshot_retention_days: shotDays,
      });
      setRetention(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save retention');
    }
  };

  const consented = roster.filter((r) => r.consented).length;

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Consent roster
      </Typography>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {loading ? (
        <CircularProgress />
      ) : (
        <Stack spacing={2}>
          <Card variant="outlined">
            <CardContent>
              <Stack direction="row" spacing={2} sx={{ mb: 1 }}>
                <Chip color="success" label={`${consented} consented`} />
                <Chip label={`${roster.length - consented} not consented`} />
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Only consented staff are monitored, and only during their
                scheduled shifts.
              </Typography>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Name</TableCell>
                    <TableCell>Role</TableCell>
                    <TableCell>Consented</TableCell>
                    <TableCell>Since</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {roster.map((r) => (
                    <TableRow key={r.profile_id}>
                      <TableCell>
                        {r.first_name} {r.last_name}
                      </TableCell>
                      <TableCell>{r.role}</TableCell>
                      <TableCell>
                        {r.consented ? (
                          <Chip size="small" color="success" label="Yes" />
                        ) : (
                          <Chip size="small" label="No" />
                        )}
                      </TableCell>
                      <TableCell>
                        {r.consented_at
                          ? new Date(r.consented_at).toLocaleDateString()
                          : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {isAdmin && retention && (
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
                  Retention settings
                </Typography>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1.5}
                  alignItems="center"
                >
                  <TextField
                    size="small"
                    type="number"
                    label="Activity retention (days)"
                    value={actDays}
                    onChange={(e) => setActDays(Number(e.target.value))}
                    sx={{ width: 220 }}
                  />
                  <TextField
                    size="small"
                    type="number"
                    label="Screenshot retention (days)"
                    value={shotDays}
                    onChange={(e) => setShotDays(Number(e.target.value))}
                    sx={{ width: 240 }}
                  />
                  <Button variant="contained" onClick={saveRetention}>
                    Save
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          )}
        </Stack>
      )}
    </Box>
  );
}
