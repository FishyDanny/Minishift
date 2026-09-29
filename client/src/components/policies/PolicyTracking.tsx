import { useEffect, useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { colors } from '../../theme/colors';
import { Badge, Callout, Icon, Progress, SectionCard } from '../ui';
import {
  getPolicyAcknowledgements,
  policyAcknowledgementsCsvUrl,
} from '../../api/hr.api';
import { errorMessageFrom } from '../../utils/errorMessage';
import { policyDate } from '../../pages/HR/policyState';
import type { PolicyAckReport } from '@shared/types/hr.types';

/**
 * Who has and has not acknowledged the version in force (#116), with the CSV
 * a venue hands to an auditor or insurer. Counts cover active staff: not the
 * owner, sample staff, or anyone whose employment has ended.
 */
export default function PolicyTracking({
  policyId,
  revision,
}: {
  policyId: string;
  revision: number;
}) {
  const [report, setReport] = useState<PolicyAckReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    getPolicyAcknowledgements(policyId)
      .then((r) => live && setReport(r))
      .catch(
        (e: unknown) =>
          live &&
          setError(errorMessageFrom(e, 'Could not load who has read it.')),
      );
    return () => {
      live = false;
    };
  }, [policyId, revision]);

  if (error) {
    return (
      <Callout tone="err" title="Acknowledgements" sx={{ mt: 2 }}>
        {error}
      </Callout>
    );
  }
  if (!report) return null;

  const total = report.acknowledged + report.outstanding;
  const pct = total > 0 ? (report.acknowledged / total) * 100 : 0;
  const outstanding = report.rows.filter((r) => !r.acknowledged_at);

  return (
    <SectionCard
      title={`Acknowledgements, v${report.version}`}
      sx={{ mt: 2 }}
      actions={
        <Button
          size="small"
          variant="outlined"
          href={policyAcknowledgementsCsvUrl(report.policy_id)}
          startIcon={<Icon name="download" size={14} />}
        >
          Export CSV
        </Button>
      }
    >
      <Stack direction="row" spacing={1} alignItems="baseline" sx={{ mb: 1 }}>
        <Typography
          sx={{
            fontFamily: colors.fontMono,
            fontSize: 22,
            color: colors.heading,
          }}
        >
          {report.acknowledged}/{total}
        </Typography>
        <Typography sx={{ color: colors.secondary }}>
          active staff have acknowledged this version
        </Typography>
      </Stack>
      <Progress
        value={pct}
        tone={total > 0 && report.outstanding === 0 ? 'success' : 'primary'}
        label="Share of staff who have acknowledged"
      />

      {total === 0 ? (
        <Typography sx={{ mt: 2, color: colors.secondary }}>
          Nobody on the team is expected to acknowledge it yet. Invite staff
          from Employees.
        </Typography>
      ) : outstanding.length === 0 ? (
        <Typography sx={{ mt: 2, color: colors.successText }}>
          Everyone has acknowledged it.
        </Typography>
      ) : (
        <Box sx={{ mt: 2 }}>
          <Typography sx={{ fontWeight: 600, mb: 1 }}>
            Still to acknowledge ({outstanding.length})
          </Typography>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {outstanding.map((r) => (
              <Box
                component="li"
                key={r.profile_id}
                sx={{
                  py: 0.75,
                  borderTop: `1px solid ${colors.border}`,
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 1,
                  alignItems: 'center',
                }}
              >
                <Typography sx={{ flex: '1 1 160px', color: colors.heading }}>
                  {r.first_name} {r.last_name}
                </Typography>
                {r.last_acknowledged_version !== null && (
                  <Badge tone="outline" size="small">
                    Read v{r.last_acknowledged_version}
                  </Badge>
                )}
                <Typography sx={{ fontSize: 13, color: colors.secondary }}>
                  {r.days_outstanding === 0
                    ? 'Published today'
                    : `${r.days_outstanding} day${r.days_outstanding === 1 ? '' : 's'} since published`}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      )}
      <Typography sx={{ mt: 1.5, fontSize: 12.5, color: colors.secondary }}>
        Version {report.version} published {policyDate(report.published_at)}.
      </Typography>
    </SectionCard>
  );
}
