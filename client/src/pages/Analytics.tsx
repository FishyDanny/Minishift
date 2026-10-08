import { useEffect, useState } from 'react';
import { Box, MenuItem, Select, Stack, Typography } from '@mui/material';
import { colors } from '../theme/colors';
import {
  Badge,
  Callout,
  CoverageHeatmap,
  DataTable,
  EmptyState,
  KpiTile,
  LoadingState,
  PageHead,
  SectionCard,
  type Column,
} from '../components/ui';
import BarChart from '../components/ui/BarChart';
import { getAnalyticsOverview } from '../api/analytics.api';
import { errorMessageFrom } from '../utils/errorMessage';
import { coverageRows, percent } from '../utils/analyticsView';
import {
  ANALYTICS_WEEK_CHOICES,
  type AnalyticsOverview,
  type StaffHours,
} from '@shared/types/analytics.types';

const shortWeek = (weekStart: string): string => {
  const [, m, d] = weekStart.split('-').map(Number);
  return `${d}/${m}`;
};

/**
 * Hours, fill rate, coverage, compliance and activity for managers (#8).
 * There is no labour cost on this page: Minishift holds no pay rates and does
 * not interpret awards, so a dollar figure would be invented.
 */
export default function Analytics() {
  const [weeks, setWeeks] = useState<number>(8);
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setData(null);
    setError(null);
    getAnalyticsOverview(weeks)
      .then((o) => live && setData(o))
      .catch((e: unknown) => {
        if (live)
          setError(errorMessageFrom(e, 'Could not load the analytics.'));
      });
    return () => {
      live = false;
    };
  }, [weeks]);

  const staffColumns: Column<StaffHours>[] = [
    { key: 'name', header: 'Staff member' },
    { key: 'hours', header: 'Hours', align: 'right', mono: true },
    { key: 'shifts', header: 'Shifts', align: 'right', mono: true },
    {
      key: 'peakMonthHours',
      header: 'Busiest month',
      align: 'right',
      render: (s) => (
        <>
          {s.peakMonthHours}h{' '}
          {s.nearMonthlyLimit && (
            <Badge tone="warning">near monthly limit</Badge>
          )}
        </>
      ),
    },
  ];

  return (
    <>
      <PageHead
        title="Analytics"
        subtitle="Hours, cover, compliance and activity from your rosters. Weeks and hours are on your venue's clock."
        actions={
          <Select
            size="small"
            value={weeks}
            onChange={(e) => setWeeks(Number(e.target.value))}
            inputProps={{ 'aria-label': 'Period' }}
          >
            {ANALYTICS_WEEK_CHOICES.map((w) => (
              <MenuItem key={w} value={w}>
                Last {w} weeks
              </MenuItem>
            ))}
          </Select>
        }
      />
      <Stack spacing={2}>
        <Callout tone="info" title="Hours, not dollars">
          Labour cost is not shown. Minishift does not hold pay rates and does
          not interpret awards or agreements, so any dollar figure would be made
          up. Scheduled hours are shown instead; your payroll tool prices them.
        </Callout>
        {error && <Callout tone="err">{error}</Callout>}
        {!data && !error && <LoadingState label="Working out your numbers…" />}
        {data && data.totals.shifts === 0 && (
          <EmptyState
            icon="activity"
            title="No shifts in this period"
            body="Roster some shifts and the numbers appear here."
          />
        )}
        {data && data.totals.shifts > 0 && (
          <>
            <Box
              sx={{
                display: 'grid',
                gap: 2,
                gridTemplateColumns: {
                  xs: 'repeat(2, 1fr)',
                  md: 'repeat(4, 1fr)',
                },
              }}
            >
              <SectionCard>
                <KpiTile
                  label="Scheduled hours"
                  value={data.totals.scheduledHours}
                />
              </SectionCard>
              <SectionCard>
                <KpiTile
                  label="Shifts filled"
                  value={percent(data.totals.fillRate)}
                />
              </SectionCard>
              <SectionCard>
                <KpiTile label="Open shifts" value={data.totals.openShifts} />
              </SectionCard>
              <SectionCard>
                <KpiTile
                  label="Staff scheduled"
                  value={data.totals.staffScheduled}
                />
              </SectionCard>
            </Box>
            <SectionCard title="Scheduled hours per week">
              <BarChart
                title="Scheduled hours per week"
                data={data.weekly.map((w) => ({
                  label: shortWeek(w.weekStart),
                  value: w.scheduledHours,
                }))}
                format={(n) => `${n}h`}
              />
            </SectionCard>
            <SectionCard title="Shifts filled per week">
              <BarChart
                title="Share of shifts filled per week"
                data={data.weekly.map((w) => ({
                  label: shortWeek(w.weekStart),
                  value: Math.round(w.fillRate * 100),
                }))}
                max={100}
                format={(n) => `${n}%`}
              />
            </SectionCard>
            <SectionCard title="Hours by person" pad={0}>
              <DataTable
                columns={staffColumns}
                rows={data.staff}
                rowKey={(s) => s.employeeId}
                empty="Nobody is rostered."
              />
            </SectionCard>
            <SectionCard title="When people are on">
              <CoverageHeatmap rows={coverageRows(data.coverage)} />
              <Typography variant="caption" sx={{ color: colors.tertiary }}>
                Darker means more staff-hours across the period, by weekday and
                hour.
              </Typography>
            </SectionCard>
            <Box
              sx={{
                display: 'grid',
                gap: 2,
                gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' },
              }}
            >
              <SectionCard title="Compliance at publish">
                <Typography sx={{ fontSize: 13 }}>
                  {data.compliance.publishes} publishes,{' '}
                  {data.compliance.publishesWithBreaches} with a breach noted:
                  daily {data.compliance.breachesByRule.daily}, monthly{' '}
                  {data.compliance.breachesByRule.monthly}, rest{' '}
                  {data.compliance.breachesByRule.rest}.
                </Typography>
              </SectionCard>
              <SectionCard title="Trades and bids">
                <Typography sx={{ fontSize: 13 }}>
                  {data.activity.tradesRequested} trades requested (
                  {data.activity.tradesApproved} approved,{' '}
                  {data.activity.tradesRejected} rejected) and{' '}
                  {data.activity.bidsPlaced} bids placed.
                </Typography>
              </SectionCard>
            </Box>
          </>
        )}
      </Stack>
    </>
  );
}
