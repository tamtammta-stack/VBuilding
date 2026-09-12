import { Box, Chip } from '@mui/material';
import { alpha } from '@mui/material/styles';

/**
 * Pill used in list rows: a coloured dot plus a label on a tinted background.
 * `color` is a theme palette key (success, error, warning, info, primary, default).
 */
export default function StatusPill({ label, color = 'default', size = 'small' }) {
  return (
    <Chip
      size={size}
      label={label}
      icon={
        <Box
          component="span"
          sx={{
            width: 7,
            height: 7,
            borderRadius: '50%',
            bgcolor: (theme) =>
              color === 'default' ? theme.palette.text.disabled : theme.palette[color].main,
          }}
        />
      }
      sx={{
        fontWeight: 600,
        border: 1,
        borderColor: (theme) =>
          color === 'default'
            ? theme.palette.divider
            : alpha(theme.palette[color].main, 0.35),
        color: (theme) =>
          color === 'default' ? theme.palette.text.secondary : theme.palette[color].main,
        bgcolor: (theme) =>
          color === 'default'
            ? 'transparent'
            : alpha(theme.palette[color].main, theme.palette.mode === 'dark' ? 0.18 : 0.1),
        // Chip's own rule for .MuiChip-icon wins on specificity, so the spacing has to live here.
        '& .MuiChip-icon': { color: 'inherit', ml: 1 },
      }}
    />
  );
}
