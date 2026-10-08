import { useEffect, useState } from 'react';
import { Box, Button, TextField, Typography } from '@mui/material';
import { colors } from '../../theme/colors';
import { Callout, Field, Modal } from '../ui';
import Icon from '../ui/Icon';
import { receiptsCsvUrl } from '../../api/rosterWeek.api';
import { defaultExportRange, exportRangeError } from './receiptExport';

interface ReceiptExportDialogProps {
  open: boolean;
  onClose: () => void;
  /** Monday ("YYYY-MM-DD") of the week on screen; the range ends there. */
  weekKey: string;
}

/**
 * Download publish receipts as CSV for a range of weeks. The file is built
 * by the server from the saved receipts, so it shows each week as it was
 * published, whatever has changed on the roster since.
 */
export default function ReceiptExportDialog({
  open,
  onClose,
  weekKey,
}: ReceiptExportDialogProps) {
  const initial = defaultExportRange(weekKey);
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);

  // Start from the week on screen each time the dialog is opened.
  useEffect(() => {
    if (!open) return;
    const range = defaultExportRange(weekKey);
    setFrom(range.from);
    setTo(range.to);
  }, [open, weekKey]);

  const problem = exportRangeError(from, to);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Export publish receipts"
      foot={
        <>
          <Button onClick={onClose}>Cancel</Button>
          {problem ? (
            <Button
              variant="contained"
              disabled
              startIcon={<Icon name="download" size={16} />}
            >
              Download CSV
            </Button>
          ) : (
            <Button
              variant="contained"
              href={receiptsCsvUrl(from, to)}
              // A new tab, so an error answer (JSON) cannot replace the roster
              // page. A file attachment does not navigate the new tab.
              target="_blank"
              rel="noopener"
              onClick={onClose}
              startIcon={<Icon name="download" size={16} />}
            >
              Download CSV
            </Button>
          )}
        </>
      }
    >
      <Box sx={{ display: 'grid', gap: 1 }}>
        <Typography sx={{ fontSize: 13, color: colors.secondary }}>
          One row per shift for every week published in the range: who
          published, the limits in force, each person's hours and any breach
          found at the time. It names your staff, so keep the file somewhere
          private.
        </Typography>
        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
          <Field label="First week from" htmlFor="receipt-export-from">
            <TextField
              id="receipt-export-from"
              type="date"
              size="small"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </Field>
          <Field label="Last week from" htmlFor="receipt-export-to">
            <TextField
              id="receipt-export-to"
              type="date"
              size="small"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </Field>
        </Box>
        {problem && <Callout tone="warn">{problem}</Callout>}
      </Box>
    </Modal>
  );
}
