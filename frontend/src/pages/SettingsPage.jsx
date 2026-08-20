import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Slider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import SettingsBrightnessIcon from '@mui/icons-material/SettingsBrightness';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '../api/client';
import PageHeader from '../components/PageHeader';
import { ACCENT_COLORS } from '../theme/buildTheme';
import { useThemeSettings } from '../theme/ThemeSettingsContext';

export default function SettingsPage() {
  const { t } = useTranslation();
  const { preferences, savedPreferences, setPreview, save, reset, saving } = useThemeSettings();
  const [message, setMessage] = useState(null);

  // savedPreferences only changes when the server confirms, so this stays accurate
  // even if the preferences arrive after this page has rendered.
  const dirty = JSON.stringify(savedPreferences) !== JSON.stringify(preferences);

  const update = (patch) => setPreview({ ...preferences, ...patch });

  async function handleSave() {
    try {
      await save(preferences);
      setMessage({ type: 'success', text: t('settings.saved') });
    } catch (e) {
      setMessage({ type: 'error', text: errorMessage(e) });
    }
  }

  async function handleReset() {
    try {
      await reset();
      setMessage({ type: 'success', text: t('settings.saved') });
    } catch (e) {
      setMessage({ type: 'error', text: errorMessage(e) });
    }
  }

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('settings.title')}
        subtitle={t('settings.subtitle')}
        actions={
          <>
            <Button startIcon={<RestartAltIcon />} onClick={handleReset} disabled={saving}>
              {t('settings.reset')}
            </Button>
            <Button variant="contained" onClick={handleSave} disabled={saving || !dirty}>
              {t('settings.save')}
            </Button>
          </>
        }
      />

      {message && (
        <Alert severity={message.type} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}
      {dirty && !message && <Alert severity="info">{t('settings.unsaved')}</Alert>}

      <Grid container spacing={2}>
        <Grid item xs={12} md={7}>
          <Card>
            <CardContent>
              <Stack spacing={3}>
                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    {t('settings.themeMode')}
                  </Typography>
                  <ToggleButtonGroup
                    exclusive
                    size="small"
                    value={preferences.themeMode}
                    onChange={(_, value) => value && update({ themeMode: value })}
                  >
                    <ToggleButton value="light">
                      <LightModeIcon fontSize="small" sx={{ mr: 1 }} />
                      {t('settings.mode.light')}
                    </ToggleButton>
                    <ToggleButton value="dark">
                      <DarkModeIcon fontSize="small" sx={{ mr: 1 }} />
                      {t('settings.mode.dark')}
                    </ToggleButton>
                    <ToggleButton value="system">
                      <SettingsBrightnessIcon fontSize="small" sx={{ mr: 1 }} />
                      {t('settings.mode.system')}
                    </ToggleButton>
                  </ToggleButtonGroup>
                </Box>

                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    {t('settings.accent')}
                  </Typography>
                  <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
                    {ACCENT_COLORS.map((color) => (
                      <Tooltip key={color.value} title={t(`settings.colors.${color.key}`)}>
                        <Box
                          role="button"
                          tabIndex={0}
                          aria-label={t(`settings.colors.${color.key}`)}
                          onClick={() => update({ accentColor: color.value })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              update({ accentColor: color.value });
                            }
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
                            outline: (theme) =>
                              preferences.accentColor === color.value
                                ? `2px solid ${theme.palette.text.primary}`
                                : 'none',
                            outlineOffset: 2,
                          }}
                        >
                          {preferences.accentColor === color.value && <CheckIcon fontSize="small" />}
                        </Box>
                      </Tooltip>
                    ))}
                  </Stack>
                </Box>

                <Box>
                  <Typography variant="subtitle2" gutterBottom>
                    {t('settings.density')}
                  </Typography>
                  <ToggleButtonGroup
                    exclusive
                    size="small"
                    value={preferences.density}
                    onChange={(_, value) => value && update({ density: value })}
                  >
                    <ToggleButton value="comfortable">
                      {t('settings.densityOptions.comfortable')}
                    </ToggleButton>
                    <ToggleButton value="compact">
                      {t('settings.densityOptions.compact')}
                    </ToggleButton>
                  </ToggleButtonGroup>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                    {t('settings.densityHint')}
                  </Typography>
                </Box>

                <Box>
                  <Typography variant="subtitle2">
                    {t('settings.borderRadius')}: {preferences.borderRadius}px
                  </Typography>
                  <Slider
                    min={0}
                    max={24}
                    step={2}
                    marks
                    value={preferences.borderRadius}
                    onChangeCommitted={(_, value) => update({ borderRadius: value })}
                  />
                </Box>

                <Box>
                  <Typography variant="subtitle2">
                    {t('settings.fontSize')}: {preferences.fontSize}px
                  </Typography>
                  <Slider
                    min={12}
                    max={18}
                    step={1}
                    marks
                    value={preferences.fontSize}
                    onChangeCommitted={(_, value) => update({ fontSize: value })}
                  />
                </Box>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={5}>
          <Card>
            <CardContent>
              <Typography variant="subtitle2" gutterBottom>
                {t('settings.preview')}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {t('settings.previewHint')}
              </Typography>

              <Stack direction="row" spacing={1} sx={{ my: 2 }}>
                <Button variant="contained">{t('settings.sampleButton')}</Button>
                <Button variant="outlined">{t('common.cancel')}</Button>
                <Chip color="success" label={t('settings.sampleChip')} />
              </Stack>

              <Typography variant="caption" color="text.secondary">
                {t('settings.sampleTable')}
              </Typography>
              <Table size="small" sx={{ mt: 1 }}>
                <TableHead>
                  <TableRow>
                    <TableCell>{t('apartments.code')}</TableCell>
                    <TableCell>{t('common.status')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {['A01.01', 'A01.02', 'A02.03'].map((code, index) => (
                    <TableRow key={code}>
                      <TableCell>{code}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={t(`enums.apartmentStatus.${index}`)}
                          color={index === 1 ? 'success' : 'default'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  );
}
