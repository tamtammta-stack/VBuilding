import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotice } from '../../hooks';
import { useThemeSettings } from '../../theme/ThemeSettingsContext';

/**
 * The appearance screen edits the theme that is already running: every change is previewed at
 * once and only saving sends it to the server. That is why "unsaved" is the gap between what is
 * on screen and what the server last confirmed, rather than a flag the form sets itself.
 */
export function useAppearanceSettings() {
  const { t } = useTranslation();
  const notice = useNotice();
  const { run } = notice;
  const { preferences, savedPreferences, setPreview, save, reset, saving } = useThemeSettings();

  const update = useCallback(
    (patch) => setPreview({ ...preferences, ...patch }),
    [preferences, setPreview],
  );

  const submit = useCallback(
    () => run(() => save(preferences), { success: t('settings.saved') }),
    [preferences, run, save, t],
  );

  const restoreDefaults = useCallback(
    () => run(() => reset(), { success: t('settings.saved') }),
    [reset, run, t],
  );

  // savedPreferences only changes when the server confirms, so the comparison stays right even
  // when the stored preferences arrive after this screen has already rendered.
  const dirty = JSON.stringify(savedPreferences) !== JSON.stringify(preferences);

  return { preferences, update, dirty, saving, notice, save: submit, reset: restoreDefaults };
}
