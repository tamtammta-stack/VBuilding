import {
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';

/**
 * The list-screen table: header, rows, loading bar, empty state and pagination in one place.
 *
 * Columns are described rather than rendered by the caller:
 *
 *   const columns = [
 *     { key: 'code', label: t('apartments.code') },
 *     { key: 'area', label: t('apartments.area'), align: 'right', render: (row) => row.area },
 *     { key: 'actions', label: '', align: 'right', render: renderActions },
 *   ];
 *
 * A column without `render` shows `row[key]`. `pagination` is the object returned by
 * `usePagedList`; omit it for a table that shows everything it is given.
 */
export default function DataTable({
  columns,
  rows,
  getRowKey = (row) => row.id,
  loading = false,
  pagination,
  emptyMessage,
  size = 'medium',
  isRowSelected,
  onRowClick,
}) {
  const { t } = useTranslation();

  return (
    <>
      {loading && <LinearProgress />}

      <TableContainer>
        <Table size={size}>
          <TableHead>
            <TableRow>
              {columns.map((column) => (
                <TableCell
                  key={column.key}
                  align={column.align}
                  padding={column.padding}
                  sx={column.headerSx ?? column.sx}
                >
                  {column.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>

          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={getRowKey(row)}
                hover
                selected={isRowSelected?.(row) ?? false}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                sx={onRowClick ? { cursor: 'pointer' } : undefined}
              >
                {columns.map((column) => (
                  <TableCell key={column.key} align={column.align} padding={column.padding}>
                    {column.render ? column.render(row) : row[column.key]}
                  </TableCell>
                ))}
              </TableRow>
            ))}

            {!loading && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} align="center" sx={{ py: 5 }}>
                  <Typography variant="body2" color="text.secondary">
                    {emptyMessage ?? t('common.noData')}
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {pagination && (
        <TablePagination
          component="div"
          rowsPerPageOptions={[12, 25, 50, 100]}
          labelRowsPerPage={t('common.rowsPerPage')}
          {...pagination}
        />
      )}
    </>
  );
}
