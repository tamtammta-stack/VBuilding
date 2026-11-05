import { Chip } from '@mui/material';
import { alpha } from '@mui/material/styles';

/**
 * Pale status pill (green "paid", red "overdue"...) matching the design language.
 * `color` is any palette key: success | warning | error | info | primary | default.
 */
export default function StatusChip({ label, color = 'default', size = 'small', icon }) {
  if (color === 'default') return <Chip size={size} label={label} icon={icon} />;

  return (
    <Chip
      size={size}
      label={label}
      icon={icon}
      sx={{
        color: `${color}.main`,
        bgcolor: (theme) =>
          alpha(theme.palette[color].main, theme.palette.mode === 'dark' ? 0.2 : 0.12),
        border: 'none',
      }}
    />
  );
}
