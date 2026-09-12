import { Card, CardContent, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import AccentColorPicker from './AccentColorPicker';
import DensityToggle from './DensityToggle';
import SliderSetting from './SliderSetting';
import ThemeModeToggle from './ThemeModeToggle';

/** The limits `buildTheme` still produces a usable theme within. */
const RADIUS = { min: 0, max: 24, step: 2 };
const FONT_SIZE = { min: 12, max: 18, step: 1 };

/**
 * Every appearance control on one card. `onChange` takes a patch rather than a whole preferences
 * object so each control only has to know about the one value it owns.
 */
export default function AppearanceForm({ preferences, onChange }) {
  const { t } = useTranslation();

  return (
    <Card>
      <CardContent>
        <Stack spacing={3}>
          <ThemeModeToggle
            value={preferences.themeMode}
            onChange={(themeMode) => onChange({ themeMode })}
          />

          <AccentColorPicker
            value={preferences.accentColor}
            onChange={(accentColor) => onChange({ accentColor })}
          />

          <DensityToggle
            value={preferences.density}
            onChange={(density) => onChange({ density })}
          />

          <SliderSetting
            label={t('settings.borderRadius')}
            value={preferences.borderRadius}
            min={RADIUS.min}
            max={RADIUS.max}
            step={RADIUS.step}
            onChange={(borderRadius) => onChange({ borderRadius })}
          />

          <SliderSetting
            label={t('settings.fontSize')}
            value={preferences.fontSize}
            min={FONT_SIZE.min}
            max={FONT_SIZE.max}
            step={FONT_SIZE.step}
            onChange={(fontSize) => onChange({ fontSize })}
          />
        </Stack>
      </CardContent>
    </Card>
  );
}
