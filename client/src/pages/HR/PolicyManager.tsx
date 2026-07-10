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
  CircularProgress,
  Alert,
  Divider,
} from '@mui/material';
import PublishIcon from '@mui/icons-material/Publish';
import AddIcon from '@mui/icons-material/Add';
import { getUser } from '../../utils/sessionUtils';
import { Role } from '@shared/types/user.types';
import { listPolicies, createPolicy, publishPolicy } from '../../api/hr.api';
import type { Policy } from '@shared/types/hr.types';

export default function PolicyManager() {
  const user = getUser();
  const isAdmin = user?.role === Role.Admin;
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setPolicies(await listPolicies());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load policies');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async () => {
    if (!title.trim() || !body.trim()) return;
    setCreating(true);
    setError(null);
    try {
      await createPolicy({ title: title.trim(), body: body.trim() });
      setTitle('');
      setBody('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create policy');
    } finally {
      setCreating(false);
    }
  };

  const handlePublish = async (id: string) => {
    try {
      await publishPolicy(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to publish policy');
    }
  };

  return (
    <Box>
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        sx={{ mb: 2 }}
      >
        <Typography variant="h6">Policies</Typography>
        <Chip
          size="small"
          color="primary"
          label={`${policies.length} versioned`}
        />
      </Stack>

      {isAdmin && (
        <Card variant="outlined" sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              New policy draft
            </Typography>
            <Stack spacing={1.5}>
              <TextField
                size="small"
                label="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <TextField
                size="small"
                label="Body"
                value={body}
                multiline
                minRows={4}
                onChange={(e) => setBody(e.target.value)}
              />
              <Box>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  disabled={creating || !title.trim() || !body.trim()}
                  onClick={handleCreate}
                >
                  Create draft
                </Button>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {loading ? (
        <CircularProgress />
      ) : policies.length === 0 ? (
        <Typography color="text.secondary">No policies yet.</Typography>
      ) : (
        <Stack spacing={1.5}>
          {policies.map((p) => {
            const published = !!p.published_at;
            return (
              <Card key={p.id} variant="outlined">
                <CardContent>
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <Box>
                      <Typography variant="subtitle1">{p.title}</Typography>
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ mt: 0.5, alignItems: 'center' }}
                      >
                        <Chip size="small" label={`v${p.version}`} />
                        {published ? (
                          <Chip
                            size="small"
                            color="success"
                            label="Published"
                          />
                        ) : (
                          <Chip size="small" color="default" label="Draft" />
                        )}
                      </Stack>
                    </Box>
                    {isAdmin && !published && (
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<PublishIcon />}
                        onClick={() => handlePublish(p.id)}
                      >
                        Publish v{p.version}
                      </Button>
                    )}
                  </Stack>
                  <Divider sx={{ my: 1.5 }} />
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ whiteSpace: 'pre-wrap' }}
                  >
                    {p.body}
                  </Typography>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
