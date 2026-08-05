import { type ReactNode } from 'react';
import { Box } from '@mui/material';

// Extracted from the copy-pasted TabPanel in HRDashboard/MonitorDashboard.
// Renders children only when its index matches the active tab.
export default function TabPanel({
  active,
  index,
  children,
}: {
  active: number;
  index: number;
  children?: ReactNode;
}) {
  if (active !== index) return null;
  return <Box sx={{ py: 2 }}>{children}</Box>;
}
