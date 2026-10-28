import { Checkbox, Chip, Stack, TableCell, TableRow, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { roleLabel } from '../../utils/roles';

const FROZEN_CELL_SX = {
  pl: 6,
  position: 'sticky',
  left: 0,
  zIndex: 1,
  bgcolor: 'background.paper',
  // The frozen column is opaque, so it misses the row hover unless the highlight is applied
  // to it explicitly.
  'tr:hover &': { bgcolor: 'action.hover' },
};

/** One role inside a feature block: a checkbox per action the feature actually declares. */
export default function MatrixRoleRow({ feature, role, matrix, editable }) {
  const { t } = useTranslation();
  const { columns, isGranted, setForRole } = matrix;

  return (
    <TableRow hover>
      <TableCell sx={FROZEN_CELL_SX}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="body2">{roleLabel(t, role.name)}</Typography>
          {role.isDefault && (
            <Chip
              label={t('roles.default')}
              size="small"
              color="primary"
              sx={{ height: 18, fontSize: 10 }}
            />
          )}
        </Stack>
      </TableCell>

      {columns.map((column) => {
        const permission = feature.actions[column];

        return (
          <TableCell key={column} align="center" padding="checkbox">
            {permission && (
              <Checkbox
                size="small"
                disabled={!editable}
                checked={isGranted(role.name, permission)}
                onChange={(event) =>
                  setForRole(role.name, {
                    feature,
                    action: column,
                    isGranted: event.target.checked,
                  })
                }
              />
            )}
          </TableCell>
        );
      })}
    </TableRow>
  );
}
