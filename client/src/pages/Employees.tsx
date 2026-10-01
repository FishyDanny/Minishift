import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  MenuItem,
  Select,
  Snackbar,
  Alert,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material/Select';

import PageHead from '../components/ui/PageHead';
import SectionCard from '../components/ui/SectionCard';
import DataTable, { type Column } from '../components/ui/DataTable';
import EmptyState from '../components/ui/EmptyState';
import LoadingState from '../components/ui/LoadingState';
import Callout from '../components/ui/Callout';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import Avatar from '../components/ui/Avatar';
import Field from '../components/ui/Field';
import Icon from '../components/ui/Icon';
import { colors } from '../theme/colors';
import { getUser } from '../utils/sessionUtils';
import {
  changeUserRole,
  emailInvite,
  generateInviteCode,
  getEmployees,
  type InviteCode,
} from '../api/user.api';
import { Role } from '@shared/types/user.types';
import type { Employee } from '@shared/types/user.types';
import { errorMessageFrom } from '../utils/errorMessage';
import { getSubscription } from '../api/billing.api';
import { EARLY_ACCESS } from '../earlyAccess';
import {
  LIMITS_ENFORCED,
  planLimitNotice,
  workspaceTier,
  type PlanTier,
} from '@shared/types/plans';
import type { SubscriptionInfo } from '@shared/types/billing.types';

const ROLE_LABEL: Record<Role, string> = {
  [Role.Admin]: 'Owner / Admin',
  [Role.Manager]: 'Manager',
  [Role.TeamLeader]: 'Team Leader',
  [Role.Employee]: 'Employee',
};

const ROLE_ORDER: Role[] = [
  Role.Admin,
  Role.Manager,
  Role.TeamLeader,
  Role.Employee,
];

const fullName = (e: Employee) => `${e.first_name} ${e.last_name}`.trim();

const formatJoined = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const errorMessage = (err: unknown, fallback: string): string =>
  errorMessageFrom(err, fallback);

export default function Employees() {
  const user = getUser();
  const isAdmin = user?.role === Role.Admin;

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | Role>('all');
  const [toast, setToast] = useState<{
    severity: 'success' | 'error';
    message: string;
  } | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteRole, setInviteRole] = useState<Role>(Role.Employee);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [invite, setInvite] = useState<InviteCode | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  // Set when the code was also sent by email: whether it really went out.
  const [invitedBy, setInvitedBy] = useState<{
    to: string;
    delivered: boolean;
  } | null>(null);
  const [sub, setSub] = useState<SubscriptionInfo | null>(null);

  useEffect(() => {
    if (EARLY_ACCESS) return;
    getSubscription()
      .then(setSub)
      .catch(() => {
        /* without it the notice assumes billing is off, which it is */
      });
  }, []);

  // Staff limits live in shared/types/plans.ts. During free early access
  // there is no staff limit, so the invite dialog shows none and never
  // blocks; the notice only appears once plans are sold.
  const billingOn = sub?.billingEnabled === true;
  const tier: PlanTier = workspaceTier(sub?.plan, billingOn);
  const limitNotice = EARLY_ACCESS
    ? null
    : planLimitNotice(
        employees.length,
        tier,
        billingOn,
        LIMITS_ENFORCED,
        EARLY_ACCESS,
      );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setEmployees(await getEmployees());
    } catch (err: unknown) {
      setError(errorMessage(err, 'Could not load the employee directory.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees
      .filter((e) => roleFilter === 'all' || e.role === roleFilter)
      .filter((e) =>
        q
          ? fullName(e).toLowerCase().includes(q) ||
            (e.email ?? '').toLowerCase().includes(q)
          : true,
      );
  }, [employees, roleFilter, search]);

  const handleRoleChange = async (employee: Employee, role: Role) => {
    // Optimistically move the row so the select does not snap back while the
    // request is in flight; reload on failure to restore the truth.
    setEmployees((prev) =>
      prev.map((e) => (e.id === employee.id ? { ...e, role } : e)),
    );
    try {
      await changeUserRole(employee.id, role);
      setToast({
        severity: 'success',
        message: `${fullName(employee)} is now ${ROLE_LABEL[role]}.`,
      });
    } catch (err: unknown) {
      setToast({
        severity: 'error',
        message: errorMessage(err, 'Could not change that role.'),
      });
      void load();
    }
  };

  const handleGenerateInvite = async () => {
    setInviteBusy(true);
    try {
      const to = inviteEmail.trim();
      if (to) {
        const sent = await emailInvite(to, inviteRole);
        setInvite({ code: sent.code, expiresAt: sent.expiresAt });
        setInvitedBy({ to, delivered: sent.emailed });
      } else {
        setInvite(await generateInviteCode(inviteRole));
        setInvitedBy(null);
      }
    } catch (err: unknown) {
      setToast({
        severity: 'error',
        message: errorMessage(err, 'Could not generate an invite code.'),
      });
    } finally {
      setInviteBusy(false);
    }
  };

  const handleCopyInvite = async () => {
    if (!invite) return;
    try {
      await navigator.clipboard.writeText(invite.code);
      setToast({ severity: 'success', message: 'Invite code copied.' });
    } catch {
      setToast({
        severity: 'error',
        message: 'Copying is blocked — select the code and copy it manually.',
      });
    }
  };

  const closeInvite = () => {
    setInviteOpen(false);
    setInvite(null);
    setInviteEmail('');
    setInvitedBy(null);
    void load();
  };

  const columns: Column<Employee>[] = [
    {
      key: 'name',
      header: 'Name',
      render: (row) => (
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Avatar name={fullName(row)} />
          <Box>
            <Typography
              sx={{ fontSize: 13, fontWeight: 600, color: colors.heading }}
            >
              {fullName(row)}
            </Typography>
            {row.email && (
              <Typography sx={{ fontSize: 11.5, color: colors.secondary }}>
                {row.email}
              </Typography>
            )}
          </Box>
        </Stack>
      ),
    },
    {
      key: 'employment_type',
      header: 'Type',
      render: (row) => (
        <Badge tone="neutral">{row.employment_type || 'unspecified'}</Badge>
      ),
    },
    {
      key: 'created_at',
      header: 'Joined',
      mono: true,
      render: (row) => formatJoined(row.created_at),
    },
    {
      key: 'role',
      header: 'Role',
      align: 'right',
      render: (row) =>
        isAdmin ? (
          <Select
            size="small"
            value={row.role}
            SelectDisplayProps={{ 'aria-label': `Role for ${fullName(row)}` }}
            onChange={(e: SelectChangeEvent) =>
              void handleRoleChange(row, e.target.value as Role)
            }
            sx={{ minWidth: 150, fontSize: 12.5 }}
          >
            {ROLE_ORDER.map((r) => (
              <MenuItem key={r} value={r} sx={{ fontSize: 12.5 }}>
                {ROLE_LABEL[r]}
              </MenuItem>
            ))}
          </Select>
        ) : (
          <Badge tone="neutral">{ROLE_LABEL[row.role]}</Badge>
        ),
    },
  ];

  return (
    <>
      <PageHead
        title="Employees"
        subtitle={
          loading
            ? 'Loading your team…'
            : `${employees.length} team member${employees.length === 1 ? '' : 's'} at ${user?.company_name ?? 'your workspace'}.`
        }
        actions={
          isAdmin ? (
            <Button
              variant="contained"
              startIcon={<Icon name="users" size={15} />}
              onClick={() => setInviteOpen(true)}
            >
              Invite staff
            </Button>
          ) : undefined
        }
      />

      <Stack spacing={2}>
        {error && (
          <Callout tone="err" title="Could not load employees">
            {error}
          </Callout>
        )}

        <SectionCard
          title="Directory"
          actions={
            <Stack
              direction="row"
              spacing={1}
              sx={{ flexWrap: 'wrap', rowGap: 1, justifyContent: 'flex-end' }}
            >
              <TextField
                size="small"
                placeholder="Search name or email"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                inputProps={{ 'aria-label': 'Search staff by name or email' }}
                sx={{ width: { xs: '100%', sm: 220 } }}
              />
              <Select
                size="small"
                value={roleFilter}
                SelectDisplayProps={{ 'aria-label': 'Filter by role' }}
                onChange={(e: SelectChangeEvent) =>
                  setRoleFilter(e.target.value as 'all' | Role)
                }
                sx={{ minWidth: 150 }}
              >
                <MenuItem value="all">All roles</MenuItem>
                {ROLE_ORDER.map((r) => (
                  <MenuItem key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </MenuItem>
                ))}
              </Select>
            </Stack>
          }
        >
          {loading ? (
            <LoadingState label="Loading employees…" />
          ) : (
            <DataTable<Employee>
              data-testid="employee-directory"
              columns={columns}
              rows={visible}
              rowKey={(row) => row.id}
              empty={
                employees.length === 0 ? (
                  <EmptyState
                    icon="users"
                    title="No one else here yet"
                    body="Invite your crew with a code — they create their own account and land straight in this workspace."
                    action={
                      isAdmin ? (
                        <Button
                          variant="contained"
                          onClick={() => setInviteOpen(true)}
                        >
                          Invite staff
                        </Button>
                      ) : undefined
                    }
                  />
                ) : (
                  <EmptyState
                    icon="search"
                    title="No matches"
                    body="No one matches that search or role filter."
                  />
                )
              }
            />
          )}
        </SectionCard>
      </Stack>

      <Modal
        open={inviteOpen}
        onClose={closeInvite}
        title="Invite staff"
        size="sm"
        foot={
          <>
            <Button variant="outlined" onClick={closeInvite}>
              Done
            </Button>
            <Button
              variant="contained"
              onClick={handleGenerateInvite}
              disabled={inviteBusy || limitNotice?.blocksInvite === true}
            >
              {inviteEmail.trim()
                ? 'Send invite'
                : invite
                  ? 'Generate another'
                  : 'Generate code'}
            </Button>
          </>
        }
      >
        <Stack spacing={2}>
          {limitNotice && (
            <Callout
              tone={limitNotice.tone}
              title={limitNotice.title}
              action={
                limitNotice.upgradeTo ? (
                  <Button href="/billing" size="small">
                    {billingOn ? 'Upgrade' : 'See planned pricing'}
                  </Button>
                ) : undefined
              }
            >
              {limitNotice.body}
            </Callout>
          )}
          <Field
            label="Role they will join as"
            htmlFor="invite-role"
            hint="They can be moved to another role later from the directory."
          >
            <Select
              size="small"
              fullWidth
              labelId="invite-role-label"
              id="invite-role"
              value={inviteRole}
              onChange={(e: SelectChangeEvent) =>
                setInviteRole(e.target.value as Role)
              }
            >
              {ROLE_ORDER.map((r) => (
                <MenuItem key={r} value={r}>
                  {ROLE_LABEL[r]}
                </MenuItem>
              ))}
            </Select>
          </Field>

          <Field
            label="Their email (optional)"
            htmlFor="invite-email"
            hint="We make the code and email them a sign-up link with it filled in. If email is not switched on yet, you get the code to pass on yourself."
          >
            <TextField
              id="invite-email"
              type="email"
              size="small"
              fullWidth
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="sam@example.com"
            />
          </Field>

          {invitedBy && (
            <Callout
              tone={invitedBy.delivered ? 'success' : 'warn'}
              title={
                invitedBy.delivered
                  ? `Invite emailed to ${invitedBy.to}.`
                  : 'Email is not switched on yet.'
              }
            >
              {invitedBy.delivered
                ? 'They can also use the code below.'
                : `Nothing was sent to ${invitedBy.to}. Share the code below with them yourself.`}
            </Callout>
          )}

          {invite && (
            <Box>
              <Typography
                sx={{ fontSize: 12, color: colors.secondary, mb: 0.5 }}
              >
                Share this code — it works once and expires{' '}
                {formatJoined(invite.expiresAt)}.
              </Typography>
              <Stack direction="row" spacing={1} alignItems="center">
                <Box
                  data-testid="invite-code"
                  sx={{
                    flex: 1,
                    fontFamily: colors.fontMono,
                    fontSize: 16,
                    letterSpacing: '0.08em',
                    color: colors.heading,
                    backgroundColor: colors.surface2,
                    border: `1px solid ${colors.border}`,
                    borderRadius: colors.radii.r,
                    padding: '10px 12px',
                  }}
                >
                  {invite.code}
                </Box>
                <Button variant="outlined" onClick={handleCopyInvite}>
                  Copy
                </Button>
              </Stack>
            </Box>
          )}

          <Callout tone="info" title="How staff join">
            They pick <b>Join Organisation</b> on the sign-up page and paste
            this code. Their account lands in this workspace with the role above
            and they can set their availability straight away.
          </Callout>
        </Stack>
      </Modal>

      <Snackbar
        open={!!toast}
        autoHideDuration={4000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {toast ? (
          <Alert severity={toast.severity} onClose={() => setToast(null)}>
            {toast.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </>
  );
}
