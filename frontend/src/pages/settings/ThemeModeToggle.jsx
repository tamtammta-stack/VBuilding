import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import SettingsBrightnessIcon from '@mui/icons-material/SettingsBrightness';
import { Box, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

/** The values `buildTheme` accepts for `themeMode`; "system" follows the operating system. */
const MODES = [
  { value: 'light', Icon: LightModeIcon, labelKey: 'settings.mode.light' },
  { value: 'dark', Icon: DarkModeIcon, labelKey: 'settings.mode.dark' },
  { value: 'system', Icon: SettingsBrightnessIcon, labelKey: 'settings.mode.system' },
];

export default function ThemeModeToggle({ value, onChange }) {
  const { t } = useTranslation();

  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>
        {t('settings.themeMode')}
      </Typography>

      <ToggleButtonGroup
        exclusive
        size="small"
        value={value}
        // A group with nothing selected reports null; ignoring it keeps a mode always chosen.
        onChange={(_, next) => next && onChange(next)}
      >
        {MODES.map(({ value: mode, Icon, labelKey }) => (
          <ToggleButton key={mode} value={mode}>
            <Icon fontSize="small" sx={{ mr: 1 }} />
            {t(labelKey)}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
}
