import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Button,
  Link,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { colors } from '../../theme/colors';
import { Badge, Callout, Field, SectionCard } from '../ui';
import { getPolicy, listPolicyVersions } from '../../api/hr.api';
import { errorMessageFrom } from '../../utils/errorMessage';
import { lineDiff, summariseDiff, type DiffLine } from '../../utils/lineDiff';
import {
  policyDate,
  policyStateLabel,
  policyStateTone,
} from '../../pages/HR/policyState';
import type { PolicyVersionSummary } from '@shared/types/hr.types';

/**
 * Every version of a policy (#113): each one opens read-only, with the name it
 * was published under, and any two can be compared line by line.
 */
export default function PolicyHistory({
  policyId,
  currentViewId,
  revision,
}: {
  policyId: string;
  currentViewId: string;
  revision: number;
}) {
  const [versions, setVersions] = useState<PolicyVersionSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [diff, setDiff] = useState<DiffLine[] | null>(null);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    let live = true;
    listPolicyVersions(policyId)
      .then((v) => {
        if (!live) return;
        setVersions(v);
        // Default comparison: the previous version against this one.
        const here = v.findIndex((x) => x.id === currentViewId);
        const older = v[here + 1];
        setTo(currentViewId);
        setFrom(older?.id ?? '');
        setDiff(null);
      })
      .catch((e: unknown) => {
        if (live) setError(errorMessageFrom(e, 'Could not load the versions.'));
      });
    return () => {
      live = false;
    };
  }, [policyId, currentViewId, revision]);

  const compare = async () => {
    if (!from || !to) return;
    setComparing(true);
    setError(null);
    try {
      const [a, b] = await Promise.all([getPolicy(from), getPolicy(to)]);
      setDiff(lineDiff(a.body, b.body));
    } catch (e) {
      setError(errorMessageFrom(e, 'Could not compare those versions.'));
    } finally {
      setComparing(false);
    }
  };

  if (!versions) return null;
  const label = (v: PolicyVersionSummary) =>
    `v${v.version}${v.published_at ? `, ${policyDate(v.published_at)}` : ', draft'}`;
  const summary = diff ? summariseDiff(diff) : null;

  return (
    <SectionCard title="Version history" sx={{ mt: 2 }}>
      <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {versions.map((v) => (
          <Box
            component="li"
            key={v.id}
            sx={{
              py: 1,
              borderTop: `1px solid ${colors.border}`,
              '&:first-of-type': { borderTop: 'none', pt: 0 },
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <Badge tone="mono" size="small">
              v{v.version}
            </Badge>
            {v.id === currentViewId ? (
              <Typography sx={{ fontWeight: 600 }}>
                {v.title}{' '}
                <span style={{ color: colors.secondary }}>(this page)</span>
              </Typography>
            ) : (
              <Link component={RouterLink} to={`/policies/${v.id}`}>
                {v.title}
              </Link>
            )}
            <Badge tone={policyStateTone(v.state)} size="small">
              {policyStateLabel(v.state)}
            </Badge>
            <Typography sx={{ fontSize: 13, color: colors.secondary }}>
              {v.published_at
                ? `Published ${policyDate(v.published_at)}`
                : 'Not published'}
              {v.published_at ? ` · ${v.acknowledged_count} acknowledged` : ''}
            </Typography>
          </Box>
        ))}
      </Box>

      {versions.length > 1 && (
        <Box sx={{ mt: 2, pt: 2, borderTop: `1px solid ${colors.border}` }}>
          <Typography sx={{ fontWeight: 600, mb: 1 }}>
            Compare versions
          </Typography>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            alignItems={{ sm: 'flex-end' }}
          >
            <Field label="From" htmlFor="compare-from">
              <Select
                id="compare-from"
                size="small"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                inputProps={{ 'aria-label': 'Compare from version' }}
                sx={{ minWidth: 170 }}
              >
                {versions.map((v) => (
                  <MenuItem key={v.id} value={v.id}>
                    {label(v)}
                  </MenuItem>
                ))}
              </Select>
            </Field>
            <Field label="To" htmlFor="compare-to">
              <Select
                id="compare-to"
                size="small"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                inputProps={{ 'aria-label': 'Compare to version' }}
                sx={{ minWidth: 170 }}
              >
                {versions.map((v) => (
                  <MenuItem key={v.id} value={v.id}>
                    {label(v)}
                  </MenuItem>
                ))}
              </Select>
            </Field>
            <Button
              variant="outlined"
              disabled={!from || !to || from === to || comparing}
              onClick={() => void compare()}
            >
              {comparing ? 'Comparing…' : 'Compare'}
            </Button>
          </Stack>

          {error && (
            <Callout tone="err" title="Could not compare" sx={{ mt: 1.5 }}>
              {error}
            </Callout>
          )}

          {diff && summary && (
            <Box sx={{ mt: 1.5 }}>
              <Typography sx={{ fontSize: 13, color: colors.secondary, mb: 1 }}>
                {summary.added === 0 && summary.removed === 0
                  ? 'The text of these two versions is the same.'
                  : `${summary.added} line${summary.added === 1 ? '' : 's'} added, ${summary.removed} removed.`}
              </Typography>
              <Box
                component="pre"
                aria-label="Differences between the two versions"
                sx={{
                  m: 0,
                  p: 1.5,
                  border: `1px solid ${colors.border}`,
                  borderRadius: colors.radii.md,
                  fontFamily: colors.fontMono,
                  fontSize: 12.5,
                  lineHeight: 1.6,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  maxHeight: 420,
                  overflow: 'auto',
                }}
              >
                {diff.map((line, i) => (
                  <Box
                    key={i}
                    component={
                      line.kind === 'added'
                        ? 'ins'
                        : line.kind === 'removed'
                          ? 'del'
                          : 'span'
                    }
                    sx={{
                      display: 'block',
                      textDecoration: 'none',
                      backgroundColor:
                        line.kind === 'added'
                          ? colors.successSoft
                          : line.kind === 'removed'
                            ? colors.errorSoft
                            : 'transparent',
                      color:
                        line.kind === 'added'
                          ? colors.successText
                          : line.kind === 'removed'
                            ? colors.errorText
                            : colors.text,
                    }}
                  >
                    {line.kind === 'added'
                      ? '+ '
                      : line.kind === 'removed'
                        ? '- '
                        : '  '}
                    {line.text}
                  </Box>
                ))}
              </Box>
            </Box>
          )}
        </Box>
      )}
    </SectionCard>
  );
}
