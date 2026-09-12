import { Box, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

/** The values `buildTheme` accepts for `density`. */
const DENSITIES = [
  { value: 'comfortable', labelKey: 'settings.densityOptions.comfortable' },
  { value: 'compact', labelKey: 'settings.densityOptions.compact' },
];

export default function DensityToggle({ value, onChange }) {
  const { t } = useTranslation();

  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>
        {t('settings.density')}
      </Typography>

      <ToggleButtonGroup
        exclusive
        size="small"
        value={value}
        // A group with nothing selected reports null; ignoring it keeps a density always chosen.
        onChange={(_, next) => next && onChange(next)}
      >
        {DENSITIES.map(({ value: density, labelKey }) => (
          <ToggleButton key={density} value={density}>
            {t(labelKey)}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
        {t('settings.densityHint')}
      </Typography>
    </Box>
  );
}
