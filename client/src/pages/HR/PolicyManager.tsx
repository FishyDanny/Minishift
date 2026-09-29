import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Box,
  Button,
  InputAdornment,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { colors } from '../../theme/colors';
import {
  Badge,
  Callout,
  EmptyState,
  Icon,
  LoadingState,
  Modal,
  PageHead,
  Progress,
  SectionCard,
} from '../../components/ui';
import PolicyEditor from '../../components/policies/PolicyEditor';
import { getUser } from '../../utils/sessionUtils';
import { errorMessageFrom } from '../../utils/errorMessage';
import { Role } from '@shared/types/user.types';
import { createPolicy, listPolicies } from '../../api/hr.api';
import type { PolicySummary } from '@shared/types/hr.types';
import { policyStateLabel, policyStateTone } from './policyState';

/**
 * The policy library (#112). Everyone in the workspace can open it: staff see
 * the policies in force and whether they have read each one, managers also see
 * drafts and how many people have acknowledged (#116), and the owner writes
 * them. Only titles are loaded here; a policy's text loads when it is opened.
 */
export default function PolicyManager() {
  const user = getUser();
  const isAdmin = user?.role === Role.Admin;
  const isManager = isAdmin || user?.role === Role.Manager;
  const navigate = useNavigate();

  const [policies, setPolicies] = useState<PolicySummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setPolicies(await listPolicies());
    } catch (e) {
      setError(errorMessageFrom(e, 'Could not load the policies.'));
      setPolicies([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (policies ?? []).filter((p) => p.title.toLowerCase().includes(q));
  }, [policies, query]);

  const toRead = (policies ?? []).filter(
    (p) => p.state === 'current' && !p.viewer_acknowledged,
  ).length;

  const handleCreate = async (value: { title: string; body: string }) => {
    setSaving(true);
    setCreateError(null);
    try {
      const draft = await createPolicy({ ...value, body_format: 'markdown' });
      setCreating(false);
      navigate(`/policies/${draft.id}`);
    } catch (e) {
      setCreateError(errorMessageFrom(e, 'Could not save the draft.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      <PageHead
        title="Policies"
        subtitle={
          isManager
            ? 'The policies your team works to, who has read them, and every version.'
            : 'The policies you work to. Open one to read it or acknowledge it.'
        }
        actions={
          isAdmin ? (
            <Button
              variant="contained"
              startIcon={<Icon name="plus" size={16} />}
              onClick={() => {
                setCreateError(null);
                setCreating(true);
              }}
            >
              New policy
            </Button>
          ) : undefined
        }
      />

      {!isManager && toRead > 0 && (
        <Callout
          tone="warn"
          title={
            toRead === 1
              ? '1 policy to read and acknowledge'
              : `${toRead} policies to read and acknowledge`
          }
          sx={{ mb: 2 }}
        >
          Open each one marked "To read" and acknowledge it at the bottom.
        </Callout>
      )}

      {error && (
        <Callout tone="err" title="Could not load the policies" sx={{ mb: 2 }}>
          {error}
        </Callout>
      )}

      <SectionCard
        title="Library"
        actions={
          <TextField
            size="small"
            placeholder="Search titles"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            inputProps={{ 'aria-label': 'Search policy titles' }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Icon name="search" size={14} />
                </InputAdornment>
              ),
            }}
            sx={{ width: { xs: 150, sm: 220 } }}
          />
        }
        pad={0}
      >
        {policies === null ? (
          <LoadingState label="Loading policies…" />
        ) : policies.length === 0 ? (
          <EmptyState
            icon="doc"
            title="No policies yet"
            body={
              isAdmin
                ? 'Write your first policy, such as a code of conduct or leave policy, and publish it for your team to acknowledge.'
                : 'Your workplace has not published any policies yet.'
            }
          />
        ) : shown.length === 0 ? (
          <Typography sx={{ p: 2, color: colors.secondary }}>
            No policy titles match "{query}".
          </Typography>
        ) : (
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {shown.map((p) => (
              <PolicyRow
                key={p.policy_group_id}
                policy={p}
                manager={isManager}
              />
            ))}
          </Box>
        )}
      </SectionCard>

      <Modal
        open={creating}
        onClose={() => setCreating(false)}
        title="New policy"
        size="lg"
      >
        {createError && (
          <Callout tone="err" title="Not saved" sx={{ mb: 2 }}>
            {createError}
          </Callout>
        )}
        <PolicyEditor
          initial={{ title: '', body: '' }}
          submitLabel="Save draft"
          busy={saving}
          onSubmit={handleCreate}
          onCancel={() => setCreating(false)}
          titleHint="Staff see this title in their policy list."
        />
      </Modal>
    </Box>
  );
}

function PolicyRow({
  policy: p,
  manager,
}: {
  policy: PolicySummary;
  manager: boolean;
}) {
  const staff = p.staff_count ?? 0;
  const acked = p.acknowledged_count ?? 0;
  const pct = staff > 0 ? (acked / staff) * 100 : 0;
  return (
    <Box
      component="li"
      sx={{
        px: 2,
        py: 1.5,
        borderTop: `1px solid ${colors.border}`,
        '&:first-of-type': { borderTop: 'none' },
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        alignItems: { sm: 'center' },
        gap: { xs: 1, sm: 2 },
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Link
          component={RouterLink}
          to={`/policies/${p.id}`}
          underline="hover"
          sx={{ fontWeight: 600, color: colors.heading, fontSize: 15 }}
        >
          {p.title}
        </Link>
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          sx={{ mt: 0.5, flexWrap: 'wrap', rowGap: 0.5 }}
        >
          <Badge tone="mono" size="small">
            v{p.version}
          </Badge>
          <Badge tone={policyStateTone(p.state)} size="small">
            {policyStateLabel(p.state)}
          </Badge>
          {manager && p.draft_id && p.state !== 'draft' && (
            <Link
              component={RouterLink}
              to={`/policies/${p.draft_id}`}
              sx={{ fontSize: 12.5 }}
            >
              Draft v{p.draft_version} waiting
            </Link>
          )}
          {!manager && p.state === 'current' && (
            <Badge
              tone={p.viewer_acknowledged ? 'success' : 'warning'}
              size="small"
            >
              {p.viewer_acknowledged ? 'Acknowledged' : 'To read'}
            </Badge>
          )}
        </Stack>
      </Box>
      {manager && p.staff_count !== null && (
        <Box sx={{ width: { xs: '100%', sm: 180 } }}>
          <Typography sx={{ fontSize: 12.5, color: colors.secondary, mb: 0.5 }}>
            <Box
              component="span"
              sx={{ fontFamily: colors.fontMono, color: colors.heading }}
            >
              {acked}/{staff}
            </Box>{' '}
            acknowledged
          </Typography>
          <Progress
            value={pct}
            tone={staff > 0 && acked === staff ? 'success' : 'primary'}
            label={`${p.title}: ${acked} of ${staff} staff acknowledged`}
          />
        </Box>
      )}
    </Box>
  );
}
