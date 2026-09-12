import { Box, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { ACCENT_COLORS } from '../../theme/buildTheme';
import AccentSwatch from './AccentSwatch';

/** The accent the whole theme is derived from; `value` is one of the `ACCENT_COLORS` values. */
export default function AccentColorPicker({ value, onChange }) {
  const { t } = useTranslation();

  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>
        {t('settings.accent')}
      </Typography>

      <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
        {ACCENT_COLORS.map((color) => (
          <AccentSwatch
            key={color.value}
            color={color}
            selected={value === color.value}
            onSelect={() => onChange(color.value)}
          />
        ))}
      </Stack>
    </Box>
  );
}
