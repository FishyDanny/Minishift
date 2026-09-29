import { useEffect, useState } from 'react';
import { Box, Button, GlobalStyles, Typography } from '@mui/material';
import { colors } from '../../theme/colors';
import { Modal, Callout, LoadingState } from '../ui';
import Icon from '../ui/Icon';
import { getPublishReceipt } from '../../api/rosterWeek.api';
import { errorMessageFrom } from '../../utils/errorMessage';
import { dayOf } from '../../utils/whyUnfilled';
import type { PublishReceipt } from '@shared/types/receipt.types';
import type { ComplianceRule } from '@shared/types/roster.types';

interface ReceiptDialogProps {
  receiptId: number | null;
  onClose: () => void;
}

const RULES: { rule: ComplianceRule; label: (r: PublishReceipt) => string }[] =
  [
    { rule: 'daily', label: (r) => `${r.limits.maxDailyHours}h daily limit` },
    {
      rule: 'monthly',
      label: (r) =>
        `${r.limits.maxMonthlyHours}h monthly limit (this week's shifts)`,
    },
    {
      rule: 'rest',
      label: (r) => `${r.limits.minRestHours}h rest between days`,
    },
  ];

const roleLabel = (tag: string) =>
  tag === 'team_leader' ? 'Team leader' : 'Team member';

/**
 * The saved record of one publish. Read-only: it shows the roster as it was
 * when published, even if shifts have changed since.
 */
export default function ReceiptDialog({
  receiptId,
  onClose,
}: ReceiptDialogProps) {
  const [receipt, setReceipt] = useState<PublishReceipt | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (receiptId === null) return;
    let live = true;
    setReceipt(null);
    setError(null);
    getPublishReceipt(receiptId)
      .then((r) => live && setReceipt(r))
      .catch((e: unknown) => {
        if (live) setError(errorMessageFrom(e, 'Could not load the receipt.'));
      });
    return () => {
      live = false;
    };
  }, [receiptId]);

  const publishedAt = receipt
    ? new Date(receipt.publishedAt).toLocaleString('en-AU', {
        timeZone: receipt.timezone,
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  return (
    <Modal
      open={receiptId !== null}
      onClose={onClose}
      size="lg"
      title="Publish receipt"
      foot={
        <>
          <Button
            onClick={() => window.print()}
            disabled={!receipt}
            startIcon={<Icon name="doc" size={16} />}
          >
            Print or save as PDF
          </Button>
          <Button variant="contained" onClick={onClose}>
            Done
          </Button>
        </>
      }
    >
      {/* Printing shows the receipt alone, not the page behind it. */}
      <GlobalStyles
        styles={{
          '@media print': {
            'body > #root': { display: 'none' },
            '.MuiDialogActions-root, .MuiDialogTitle-root button': {
              display: 'none',
            },
            '.MuiDialog-paper': { boxShadow: 'none', maxWidth: 'none' },
          },
        }}
      />
      {!receipt && !error && <LoadingState label="Loading the receipt…" />}
      {error && (
        <Callout tone="err" title="Receipt not available">
          {error}
        </Callout>
      )}
      {receipt && (
        <Box sx={{ display: 'grid', gap: 2 }}>
          <Box>
            <Typography
              sx={{ fontSize: 16, fontWeight: 600, color: colors.heading }}
            >
              Week of {dayOf(receipt.weekStart)} to {dayOf(receipt.weekEnd)}{' '}
              {receipt.weekEnd.slice(0, 4)}
            </Typography>
            <Typography sx={{ fontSize: 13, color: colors.secondary }}>
              Published by {receipt.publishedByName}, {publishedAt} (
              {receipt.timezone})
            </Typography>
          </Box>

          <Box>
            <Typography
              component="h3"
              sx={{
                fontSize: 13,
                fontWeight: 600,
                color: colors.heading,
                mb: 0.75,
              }}
            >
              Checks against your limits
            </Typography>
            <Box
              component="ul"
              sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 0.75 }}
            >
              {RULES.map(({ rule, label }) => {
                const breaches = receipt.violations.filter(
                  (v) => v.rule === rule,
                );
                return (
                  <Box component="li" key={rule}>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                      <Box
                        sx={{
                          color: breaches.length
                            ? colors.warningText
                            : colors.successText,
                          display: 'flex',
                        }}
                      >
                        <Icon
                          name={breaches.length ? 'alert' : 'check'}
                          size={15}
                        />
                      </Box>
                      <Typography sx={{ fontSize: 13, color: colors.text }}>
                        {label(receipt)}:{' '}
                        <b>
                          {breaches.length === 0
                            ? 'no breaches'
                            : `${breaches.length} ${breaches.length === 1 ? 'breach' : 'breaches'}, published anyway`}
                        </b>
                      </Typography>
                    </Box>
                    {breaches.map((b, i) => (
                      <Typography
                        key={`${b.employeeId}-${i}`}
                        sx={{
                          fontSize: 12.5,
                          color: colors.secondary,
                          pl: 3.25,
                        }}
                      >
                        {b.detail}
                      </Typography>
                    ))}
                  </Box>
                );
              })}
            </Box>
          </Box>

          <Typography sx={{ fontSize: 13, color: colors.text }}>
            {receipt.totals.assignedShifts} of {receipt.totals.totalShifts}{' '}
            shifts assigned, {receipt.totals.totalHours}h in total, across{' '}
            {receipt.totals.staffCount} staff.
            {receipt.totals.unassignedShifts > 0 &&
              ` ${receipt.totals.unassignedShifts} ${receipt.totals.unassignedShifts === 1 ? 'shift was' : 'shifts were'} still open.`}
          </Typography>

          {receipt.hoursByPerson.length > 0 && (
            <ReceiptTable
              caption="Hours per person"
              head={['Staff member', 'Shifts', 'Hours']}
              rows={receipt.hoursByPerson.map((p) => [
                p.employeeName,
                String(p.shifts),
                `${p.hours}h`,
              ])}
            />
          )}

          <ReceiptTable
            caption="Shifts"
            head={['Day', 'Time', 'Role', 'Staff member']}
            rows={receipt.shifts.map((s) => [
              dayOf(s.date),
              `${s.startTime}–${s.endTime}`,
              roleLabel(s.roleTag),
              s.employeeName ?? 'Open',
            ])}
          />

          <Typography sx={{ fontSize: 12, color: colors.secondary }}>
            A record of the roster as published, checked against the limits set
            in your Settings at the time. It is not an award check or legal
            advice, and it does not change if the roster is edited later.
          </Typography>
        </Box>
      )}
    </Modal>
  );
}

function ReceiptTable({
  caption,
  head,
  rows,
}: {
  caption: string;
  head: string[];
  rows: string[][];
}) {
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Box
        component="table"
        sx={{
          width: '100%',
          borderCollapse: 'collapse',
          fontSize: 12.5,
          '& caption': {
            textAlign: 'left',
            fontWeight: 600,
            fontSize: 13,
            color: colors.heading,
            pb: 0.75,
          },
          '& th, & td': {
            textAlign: 'left',
            padding: '6px 8px',
            borderBottom: `1px solid ${colors.border}`,
            whiteSpace: 'nowrap',
          },
          '& th': { color: colors.secondary, fontWeight: 600 },
          '& td:first-of-type, & th:first-of-type': { pl: 0 },
        }}
      >
        <caption>{caption}</caption>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </Box>
    </Box>
  );
}
