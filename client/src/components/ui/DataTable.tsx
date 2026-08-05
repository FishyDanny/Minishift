import { type ReactNode } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Box,
} from '@mui/material';
import { colors } from '../../theme/colors';

export interface Column<Row> {
  key: string;
  header: ReactNode;
  align?: 'left' | 'right' | 'center';
  width?: number | string;
  mono?: boolean;
  render?: (row: Row, index: number) => ReactNode;
}

// `.table` — hairline data table. Pass columns + rows; render cells via
// column.render or fall back to row[column.key].
// `Row` is only constrained to `object` so plain interfaces (which have no
// index signature) can be passed without being widened at every call site.
// Key lookup for the no-render fallback is narrowed inside the cell instead.
export default function DataTable<Row extends object>({
  columns,
  rows,
  empty,
  onRowClick,
  rowKey,
  'data-testid': testId,
}: {
  columns: Column<Row>[];
  rows: Row[];
  empty?: ReactNode;
  onRowClick?: (row: Row) => void;
  rowKey?: (row: Row, index: number) => string;
  // Stays on the wrapper whether the table has rows or is showing its empty
  // state, so a test can assert on either without a second selector.
  'data-testid'?: string;
}) {
  if (rows.length === 0 && empty) {
    return (
      <Box
        data-testid={testId}
        sx={{ padding: '24px 14px', color: colors.secondary, fontSize: 13 }}
      >
        {empty}
      </Box>
    );
  }
  return (
    <TableContainer
      component={Box}
      data-testid={testId}
      sx={{ border: 'none' }}
    >
      <Table size="small" sx={{ borderCollapse: 'collapse' }}>
        <TableHead>
          <TableRow>
            {columns.map((c) => (
              <TableCell
                key={c.key}
                align={c.align ?? 'left'}
                sx={{ width: c.width }}
              >
                {c.header}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row, i) => (
            <TableRow
              key={rowKey ? rowKey(row, i) : i}
              hover={!!onRowClick}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              sx={onRowClick ? { cursor: 'pointer' } : undefined}
            >
              {columns.map((c) => (
                <TableCell
                  key={c.key}
                  align={c.align ?? 'left'}
                  sx={
                    c.mono
                      ? { fontFamily: colors.fontMono, color: colors.heading }
                      : undefined
                  }
                >
                  {c.render
                    ? c.render(row, i)
                    : (((row as Record<string, unknown>)[c.key] as ReactNode) ??
                      '—')}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
