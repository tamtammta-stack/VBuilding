import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import {
  Checkbox,
  Chip,
  IconButton,
  Stack,
  TableCell,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';

/** The tint that separates one feature block from the next, readable in both palettes. */
const featureTint = (theme) =>
  alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.14 : 0.06);

const FROZEN_CELL_SX = {
  position: 'sticky',
  left: 0,
  // Below the sticky header (z-index 2 by default) so it scrolls under it.
  zIndex: 1,
  // Opaque base plus the tint on top: a translucent frozen column would let the cells
  // scrolling behind it show through.
  bgcolor: 'background.paper',
  backgroundImage: (theme) => {
    const tint = featureTint(theme);
    return `linear-gradient(${tint}, ${tint})`;
  },
};

/**
 * The header row of one feature block. Its checkboxes apply an action to every role at once and
 * report how many roles already have it through the indeterminate state.
 */
export default function MatrixFeatureRow({ feature, matrix, editable }) {
  const { columns, roles, roleCountWith, setForEveryRole, isCollapsed, toggleCollapsed } = matrix;

  return (
    <TableRow sx={{ bgcolor: featureTint, '& td': { borderBottom: 0 } }}>
      <TableCell sx={FROZEN_CELL_SX}>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <IconButton size="small" onClick={() => toggleCollapsed(feature.key)}>
            {isCollapsed(feature.key) ? (
              <ExpandMoreIcon fontSize="small" />
            ) : (
              <ExpandLessIcon fontSize="small" />
            )}
          </IconButton>
          <Typography variant="body2" fontWeight={700}>
            {feature.displayName}
          </Typography>
          <Tooltip title={feature.key}>
            <InfoOutlinedIcon sx={{ fontSize: 14, color: 'text.disabled', ml: 0.5 }} />
          </Tooltip>
          <Chip
            label={feature.groupName}
            size="small"
            variant="outlined"
            sx={{ ml: 1, height: 20, fontSize: 11 }}
          />
        </Stack>
      </TableCell>

      {columns.map((column) => {
        const permission = feature.actions[column];
        const grantedCount = permission ? roleCountWith(permission) : 0;

        return (
          <TableCell key={column} align="center" padding="checkbox">
            {permission && (
              <Checkbox
                size="small"
                disabled={!editable}
                checked={grantedCount === roles.length && roles.length > 0}
                indeterminate={grantedCount > 0 && grantedCount < roles.length}
                onChange={(event) =>
                  setForEveryRole({ feature, action: column, isGranted: event.target.checked })
                }
              />
            )}
          </TableCell>
        );
      })}
    </TableRow>
  );
}
