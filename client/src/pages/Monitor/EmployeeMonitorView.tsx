import { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Alert,
  Stack,
  Button,
  List,
  ListItem,
  ListItemText,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  getSelf,
  revokeSelfConsent,
  deleteSelfData,
  exportSelf,
  type SelfMonitorData,
} from '../../api/monitor.api';

const SEV_COLOR: Record<string, 'success' | 'warning' | 'error'> = {
  low: 'success',
  medium: 'warning',
  high: 'error',
};

export default function EmployeeMonitorView() {
  const [data, setData] = useState<SelfMonitorData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await getSelf());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleExport = async () => {
    try {
      await exportSelf();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed');
    }
  };

  const handleRevoke = async () => {
    try {
      await revokeSelfConsent();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Revoke failed');
    }
  };

  const handleDelete = async () => {
    setConfirmDelete(false);
    try {
      await deleteSelfData();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 6 }}>
      <Typography variant="h5" sx={{ mb: 0.5 }}>
        Your monitored activity
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Transparency: here is everything captured about you. Capture happens
        only while you are on a scheduled shift, and only if you have consented.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {loading ? (
        <CircularProgress />
      ) : (
        data && (
          <Stack spacing={2}>
            <Card variant="outlined">
              <CardContent>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                >
                  <Box>
                    <Typography variant="subtitle2">Consent status</Typography>
                    {data.consent && !data.consent.revoked_at ? (
                      <Chip
                        color="success"
                        label={`Consented ${new Date(data.consent.consented_at).toLocaleDateString()}`}
                      />
                    ) : (
                      <Chip label="Not consenting" />
                    )}
                  </Box>
                  {data.consent && !data.consent.revoked_at && (
                    <Button
                      variant="outlined"
                      color="warning"
                      onClick={handleRevoke}
                    >
                      Revoke consent
                    </Button>
                  )}
                </Stack>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 1 }}
                >
                  Retention: activity {data.retention.activity_retention_days}d
                  · screenshots {data.retention.screenshot_retention_days}d.
                </Typography>
              </CardContent>
            </Card>

            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Recent activity ({data.activity.length})
                </Typography>
                {data.activity.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    None captured.
                  </Typography>
                ) : (
                  <List dense>
                    {data.activity.slice(0, 20).map((a) => (
                      <div key={a.id}>
                        <ListItem>
                          <ListItemText
                            primary={
                              a.active_window_title ?? a.active_url ?? '—'
                            }
                            secondary={`${new Date(a.ts).toLocaleString()} · ${Math.round(a.duration_ms / 1000)}s active · ${Math.round(a.idle_ms / 1000)}s idle`}
                          />
                        </ListItem>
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
                  Flagged sites ({data.flagged.length})
                </Typography>
                {data.flagged.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    None flagged.
                  </Typography>
                ) : (
                  <Stack spacing={0.5}>
                    {data.flagged.map((f) => (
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
                        <Typography variant="body2" color="text.secondary">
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
                  Screenshots ({data.screenshots.length})
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 1 }}
                >
                  Storage layer TBD — metadata only shown here. Screenshots
                  auto-purge at retention.
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Button variant="outlined" onClick={handleExport}>
                    Export my data (JSON)
                  </Button>
                  <Button
                    variant="outlined"
                    color="error"
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete my data
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        )
      )}

      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)}>
        <DialogTitle>Delete your monitored data?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            This permanently deletes your captured activity, flags, and
            screenshots. This cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(false)}>Cancel</Button>
          <Button color="error" onClick={handleDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
