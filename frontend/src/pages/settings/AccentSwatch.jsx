import CheckIcon from '@mui/icons-material/Check';
import { Box, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';

/** Keys that activate a native button, mirrored here because the swatch is a styled div. */
const ACTIVATION_KEYS = ['Enter', ' '];

/**
 * One accent colour to choose from. It is a coloured circle rather than a real button so the
 * colour is the whole control, which is why the button semantics are spelled out by hand.
 *
 * `color` is an entry of `ACCENT_COLORS`: `{ key, value }`.
 */
export default function AccentSwatch({ color, selected, onSelect }) {
  const { t } = useTranslation();
  const label = t(`settings.colors.${color.key}`);

  return (
    <Tooltip title={label}>
      <Box
        role="button"
        tabIndex={0}
        aria-label={label}
        onClick={onSelect}
        onKeyDown={(event) => {
          if (!ACTIVATION_KEYS.includes(event.key)) return;
          // Space would scroll the page instead of picking the colour.
          event.preventDefault();
          onSelect();
        }}
        sx={{
          width: 36,
          height: 36,
          borderRadius: '50%',
          bgcolor: color.value,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          outline: (theme) => (selected ? `2px solid ${theme.palette.text.primary}` : 'none'),
          outlineOffset: 2,
        }}
      >
        {selected && <CheckIcon fontSize="small" />}
      </Box>
    </Tooltip>
  );
}
