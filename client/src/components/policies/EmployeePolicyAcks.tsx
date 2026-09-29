import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Card,
  CardContent,
  Chip,
  Divider,
  Link,
  Stack,
  Typography,
} from '@mui/material';
import { getEmployeePolicyAcks } from '../../api/hr.api';
import { errorMessageFrom } from '../../utils/errorMessage';
import { policyDate } from '../../pages/HR/policyState';
import type { EmployeePolicyAck } from '@shared/types/hr.types';

/**
 * Which policies this person has acknowledged, at which version and when
 * (#116): the per-employee side of the tracking report.
 */
export default function EmployeePolicyAcks({
  profileId,
}: {
  profileId: string;
}) {
  const [acks, setAcks] = useState<EmployeePolicyAck[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    getEmployeePolicyAcks(profileId)
      .then((a) => live && setAcks(a))
      .catch(
        (e: unknown) =>
          live &&
          setError(errorMessageFrom(e, 'Could not load acknowledgements.')),
      );
    return () => {
      live = false;
    };
  }, [profileId]);

  return (
    <Card variant="outlined" sx={{ mb: 2 }}>
      <CardContent>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Policy acknowledgements
        </Typography>
        {error ? (
          <Typography variant="body2" color="error">
            {error}
          </Typography>
        ) : acks === null ? (
          <Typography variant="body2" color="text.secondary">
            Loading…
          </Typography>
        ) : acks.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No policies acknowledged yet.
          </Typography>
        ) : (
          <Stack divider={<Divider />}>
            {acks.map((a) => {
              const behind =
                a.current_version !== null && a.current_version !== a.version;
              return (
                <Stack
                  key={`${a.policy_id}-${a.version}`}
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  sx={{ py: 0.75, flexWrap: 'wrap', rowGap: 0.5 }}
                >
                  <Link component={RouterLink} to={`/policies/${a.policy_id}`}>
                    {a.title}
                  </Link>
                  <Chip size="small" label={`v${a.version}`} />
                  <Typography variant="body2" color="text.secondary">
                    {policyDate(a.acknowledged_at)}
                  </Typography>
                  {behind && (
                    <Chip
                      size="small"
                      color="warning"
                      label={`v${a.current_version} now in force`}
                    />
                  )}
                  {a.current_version === null && (
                    <Chip size="small" label="Withdrawn" />
                  )}
                </Stack>
              );
            })}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
