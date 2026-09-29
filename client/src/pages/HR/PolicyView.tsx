import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import { Box, Button, Link, Stack, Typography } from '@mui/material';
import { colors } from '../../theme/colors';
import {
  Badge,
  Callout,
  Icon,
  LoadingState,
  Modal,
  PageHead,
  SectionCard,
} from '../../components/ui';
import MarkdownView from '../../components/MarkdownView';
import PolicyEditor from '../../components/policies/PolicyEditor';
import PolicyHistory from '../../components/policies/PolicyHistory';
import PolicyTracking from '../../components/policies/PolicyTracking';
import { getUser } from '../../utils/sessionUtils';
import { errorMessageFrom } from '../../utils/errorMessage';
import { Role } from '@shared/types/user.types';
import {
  acknowledgePolicy,
  createPolicy,
  deletePolicyDraft,
  getPolicy,
  publishPolicy,
  updatePolicyDraft,
  withdrawPolicy,
} from '../../api/hr.api';
import type { PolicyDetail } from '@shared/types/hr.types';
import { policyDate, policyStateLabel, policyStateTone } from './policyState';

type Dialog = 'edit' | 'new-version' | 'delete' | 'withdraw' | null;

/**
 * One policy version (#112): its text, where it stands, the acknowledge
 * button, and for managers who has read it (#116) and every version (#113).
 * The owner edits drafts, publishes, starts a new version or withdraws (#115).
 */
export default function PolicyView() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const user = getUser();
  const isAdmin = user?.role === Role.Admin;
  const isManager = isAdmin || user?.role === Role.Manager;

  const [policy, setPolicy] = useState<PolicyDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  // Bumped after anything that changes acknowledgements or versions, so the
  // tracking and history panels reload with the page.
  const [revision, setRevision] = useState(0);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      setPolicy(await getPolicy(id));
    } catch (e) {
      setPolicy(null);
      setLoadError(errorMessageFrom(e, 'Could not open this policy.'));
    }
  }, [id]);

  useEffect(() => {
    setPolicy(null);
    void load();
  }, [load]);

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      setRevision((r) => r + 1);
    } catch (e) {
      setActionError(errorMessageFrom(e, fallback));
    } finally {
      setBusy(false);
    }
  };

  if (loadError) {
    return (
      <Box>
        <BackLink />
        <Callout tone="err" title="This policy could not be opened">
          {loadError}
        </Callout>
      </Box>
    );
  }
  if (!policy) return <LoadingState label="Opening policy…" />;

  const p = policy;
  const isDraft = p.state === 'draft';
  const isCurrent = p.state === 'current';
  const hasOtherCurrent = p.current_id !== null && p.current_id !== p.id;

  return (
    <Box>
      <BackLink />
      <PageHead
        title={p.title}
        subtitle={
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            component="span"
            sx={{ flexWrap: 'wrap', rowGap: 0.5 }}
          >
            <Badge tone="mono" size="small">
              v{p.version}
            </Badge>
            <Badge tone={policyStateTone(p.state)} size="small">
              {policyStateLabel(p.state)}
            </Badge>
            <span>
              {p.published_at
                ? `Published ${policyDate(p.published_at)}`
                : `Draft started ${policyDate(p.created_at)}`}
            </span>
          </Stack>
        }
        actions={
          isAdmin ? (
            <Stack
              direction="row"
              spacing={1}
              sx={{ flexWrap: 'wrap', rowGap: 1 }}
            >
              {isDraft && (
                <>
                  <Button variant="outlined" onClick={() => setDialog('edit')}>
                    Edit draft
                  </Button>
                  <Button
                    variant="outlined"
                    color="error"
                    onClick={() => setDialog('delete')}
                  >
                    Delete draft
                  </Button>
                  <Button
                    variant="contained"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        await publishPolicy(p.id);
                        await load();
                      }, 'Could not publish this draft.')
                    }
                  >
                    Publish v{p.version}
                  </Button>
                </>
              )}
              {isCurrent && !p.draft_id && (
                <Button
                  variant="outlined"
                  onClick={() => setDialog('new-version')}
                >
                  New version
                </Button>
              )}
              {isCurrent && (
                <Button
                  variant="outlined"
                  color="warning"
                  onClick={() => setDialog('withdraw')}
                >
                  Withdraw
                </Button>
              )}
            </Stack>
          ) : undefined
        }
      />

      {actionError && (
        <Callout tone="err" title="That did not work" sx={{ mb: 2 }}>
          {actionError}
        </Callout>
      )}

      {isManager && p.draft_id && p.draft_id !== p.id && (
        <Callout
          tone="info"
          title="A new draft of this policy is waiting"
          sx={{ mb: 2 }}
          action={
            <Button
              component={RouterLink}
              to={`/policies/${p.draft_id}`}
              size="small"
            >
              Open draft
            </Button>
          }
        >
          Staff keep seeing this version until the draft is published.
        </Callout>
      )}

      {p.state === 'superseded' && (
        <Callout
          tone="info"
          title={`This is version ${p.version}, which has been replaced.`}
          sx={{ mb: 2 }}
          action={
            hasOtherCurrent ? (
              <Button
                component={RouterLink}
                to={`/policies/${p.current_id}`}
                size="small"
              >
                Read v{p.current_version}
              </Button>
            ) : undefined
          }
        >
          It is kept exactly as it was published, so you can see what was agreed
          to at the time.
        </Callout>
      )}

      {p.state === 'withdrawn' && (
        <Callout
          tone="warn"
          title="This policy has been withdrawn"
          sx={{ mb: 2 }}
        >
          It was taken out of force on {policyDate(p.archived_at)} and nobody is
          asked to acknowledge it. Its history and acknowledgements are kept.
        </Callout>
      )}

      {isDraft && (
        <Callout
          tone="info"
          title="Draft: staff cannot see this yet"
          sx={{ mb: 2 }}
        >
          Publishing makes it the version in force and asks every active staff
          member to acknowledge it.
          {p.current_id ? ` It replaces version ${p.current_version}.` : ''}
        </Callout>
      )}

      <SectionCard>
        <Box
          component="article"
          aria-label={`${p.title}, version ${p.version}`}
        >
          <MarkdownView source={p.body} format={p.body_format} />
        </Box>
      </SectionCard>

      {isCurrent && !isAdmin && (
        <AcknowledgePanel
          policy={p}
          busy={busy}
          onAcknowledge={() =>
            void run(async () => {
              await acknowledgePolicy(p.id, p.version);
              await load();
            }, 'Could not record your acknowledgement.')
          }
        />
      )}

      {isManager && p.current_id && (
        <PolicyTracking policyId={p.current_id} revision={revision} />
      )}

      <PolicyHistory policyId={p.id} currentViewId={p.id} revision={revision} />

      <Modal
        open={dialog === 'edit' || dialog === 'new-version'}
        onClose={() => setDialog(null)}
        title={dialog === 'edit' ? `Edit draft v${p.version}` : 'New version'}
        size="lg"
      >
        <PolicyEditor
          initial={{ title: p.title, body: p.body }}
          submitLabel={dialog === 'edit' ? 'Save draft' : 'Save as draft'}
          busy={busy}
          titleHint={
            dialog === 'new-version'
              ? 'Renaming here changes the new version only. Earlier versions keep the name they were published under.'
              : undefined
          }
          onCancel={() => setDialog(null)}
          onSubmit={(value) =>
            void run(async () => {
              if (dialog === 'edit') {
                await updatePolicyDraft(p.id, {
                  ...value,
                  body_format: 'markdown',
                });
                setDialog(null);
                await load();
              } else {
                const draft = await createPolicy({
                  ...value,
                  body_format: 'markdown',
                  policy_group_id: p.policy_group_id,
                });
                setDialog(null);
                navigate(`/policies/${draft.id}`);
              }
            }, 'Could not save the draft.')
          }
        />
      </Modal>

      <Modal
        open={dialog === 'delete'}
        onClose={() => setDialog(null)}
        title="Delete this draft?"
        size="sm"
        foot={
          <>
            <Button variant="outlined" onClick={() => setDialog(null)}>
              Keep it
            </Button>
            <Button
              variant="contained"
              color="error"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await deletePolicyDraft(p.id);
                  setDialog(null);
                  navigate(
                    p.current_id ? `/policies/${p.current_id}` : '/policies',
                  );
                }, 'Could not delete this draft.')
              }
            >
              Delete draft
            </Button>
          </>
        }
      >
        <Typography>
          Draft v{p.version} has never been published, so nobody has seen or
          acknowledged it. Deleting it cannot be undone.
        </Typography>
      </Modal>

      <Modal
        open={dialog === 'withdraw'}
        onClose={() => setDialog(null)}
        title="Withdraw this policy?"
        size="sm"
        foot={
          <>
            <Button variant="outlined" onClick={() => setDialog(null)}>
              Keep it in force
            </Button>
            <Button
              variant="contained"
              color="warning"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await withdrawPolicy(p.id);
                  setDialog(null);
                  await load();
                }, 'Could not withdraw this policy.')
              }
            >
              Withdraw
            </Button>
          </>
        }
      >
        <Typography>
          Staff will no longer be asked to acknowledge "{p.title}". Every
          version and every acknowledgement stays on record. To replace the
          wording instead, start a new version.
        </Typography>
      </Modal>
    </Box>
  );
}

function BackLink() {
  return (
    <Link
      component={RouterLink}
      to="/policies"
      underline="hover"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        mb: 1.5,
        fontSize: 13.5,
        color: colors.secondary,
      }}
    >
      <Icon name="chevron-left" size={14} />
      All policies
    </Link>
  );
}

function AcknowledgePanel({
  policy: p,
  busy,
  onAcknowledge,
}: {
  policy: PolicyDetail;
  busy: boolean;
  onAcknowledge: () => void;
}) {
  if (p.viewer_acknowledged_at) {
    return (
      <Callout
        tone="success"
        title="You have acknowledged this version"
        sx={{ mt: 2 }}
      >
        Recorded on {policyDate(p.viewer_acknowledged_at)}. You can come back
        and read it at any time.
      </Callout>
    );
  }
  return (
    <SectionCard sx={{ mt: 2 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        alignItems={{ sm: 'center' }}
        justifyContent="space-between"
      >
        <Typography>
          Acknowledging records that you have read version {p.version} of this
          policy.
        </Typography>
        <Button
          variant="contained"
          disabled={busy}
          onClick={onAcknowledge}
          sx={{ flex: 'none' }}
        >
          I have read this policy
        </Button>
      </Stack>
    </SectionCard>
  );
}
