import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import { useTranslation } from 'react-i18next';
import MatrixFeatureRow from './MatrixFeatureRow';
import MatrixRoleRow from './MatrixRoleRow';

const FROZEN_HEADER_SX = {
  minWidth: 260,
  position: 'sticky',
  left: 0,
  // Above the sticky header row itself, so the corner cell stays opaque in both directions.
  zIndex: 3,
  bgcolor: 'background.paper',
};

/**
 * One block per feature, one row per role, one column per action. The whole `matrix` object is
 * passed down because every row needs the same handful of readers and writers from it.
 */
export default function PermissionMatrixTable({ matrix, editable }) {
  const { t } = useTranslation();
  const { columns, visibleFeatures, roles, loading, isCollapsed } = matrix;

  const rowsOf = (feature) => [
    <MatrixFeatureRow key={feature.key} feature={feature} matrix={matrix} editable={editable} />,
    ...(isCollapsed(feature.key)
      ? []
      : roles.map((role) => (
          <MatrixRoleRow
            key={`${feature.key}:${role.id}`}
            feature={feature}
            role={role}
            matrix={matrix}
            editable={editable}
          />
        ))),
  ];

  return (
    <TableContainer sx={{ maxHeight: '70vh' }}>
      <Table stickyHeader size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={FROZEN_HEADER_SX}>{t('roles.feature')}</TableCell>
            {columns.map((column) => (
              <TableCell
                key={column}
                align="center"
                sx={{ minWidth: 96, bgcolor: 'background.paper' }}
              >
                {t(`permissionActions.${column}`, { defaultValue: column })}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>

        <TableBody>
          {visibleFeatures.flatMap(rowsOf)}

          {!loading && visibleFeatures.length === 0 && (
            <TableRow>
              <TableCell colSpan={columns.length + 1} align="center" sx={{ py: 5 }}>
                {t('roles.noMatch')}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
