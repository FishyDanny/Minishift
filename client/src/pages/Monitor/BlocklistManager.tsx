import { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Button,
  TextField,
  Stack,
  Card,
  CardContent,
  Chip,
  IconButton,
  CircularProgress,
  Alert,
  Select,
  MenuItem,
  InputLabel,
  FormControl,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import { getUser } from '../../utils/sessionUtils';
import { Role } from '@shared/types/user.types';
import {
  listBlocklist,
  createBlocklist,
  deleteBlocklist,
} from '../../api/monitor.api';
import type {
  BlocklistEntry,
  MonitorSeverity,
} from '@shared/types/monitor.types';

const SEV: MonitorSeverity[] = ['low', 'medium', 'high'];
const SEV_COLOR: Record<MonitorSeverity, 'success' | 'warning' | 'error'> = {
  low: 'success',
  medium: 'warning',
  high: 'error',
};

export default function BlocklistManager() {
  const user = getUser();
  const isAdmin = user?.role === Role.Admin;
  const [entries, setEntries] = useState<BlocklistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pattern, setPattern] = useState('');
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState<MonitorSeverity>('medium');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setEntries(await listBlocklist());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load blocklist');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const add = async () => {
    if (!pattern.trim()) return;
    setBusy(true);
    try {
      await createBlocklist({
        pattern: pattern.trim(),
        category: category.trim() || undefined,
        severity,
      });
      setPattern('');
      setCategory('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to add pattern');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    setBusy(true);
    try {
      await deleteBlocklist(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to remove');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>
        Blocklist — inappropriate-site patterns
      </Typography>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {isAdmin && (
        <Card variant="outlined" sx={{ mb: 3 }}>
          <CardContent>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              alignItems="center"
            >
              <TextField
                size="small"
                label="Pattern (URL / glob)"
                value={pattern}
                onChange={(e) => setPattern(e.target.value)}
                sx={{ flex: 2 }}
              />
              <TextField
                size="small"
                label="Category (optional)"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                sx={{ flex: 1 }}
              />
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Severity</InputLabel>
                <Select
                  label="Severity"
                  value={severity}
                  onChange={(e) =>
                    setSeverity(e.target.value as MonitorSeverity)
                  }
                >
                  {SEV.map((s) => (
                    <MenuItem key={s} value={s}>
                      {s}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                disabled={busy || !pattern.trim()}
                onClick={add}
              >
                Add
              </Button>
            </Stack>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <CircularProgress />
      ) : entries.length === 0 ? (
        <Typography color="text.secondary">
          No blocklist patterns. Add one above to flag matched URLs.
        </Typography>
      ) : (
        <Stack spacing={1}>
          {entries.map((e) => (
            <Card key={e.id} variant="outlined">
              <CardContent>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography
                      variant="body2"
                      sx={{ fontFamily: 'monospace' }}
                    >
                      {e.pattern}
                    </Typography>
                    {e.category && <Chip size="small" label={e.category} />}
                    <Chip
                      size="small"
                      color={SEV_COLOR[e.severity]}
                      label={e.severity}
                    />
                  </Stack>
                  {isAdmin && (
                    <IconButton
                      size="small"
                      disabled={busy}
                      onClick={() => remove(e.id)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )}
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Box>
  );
}
