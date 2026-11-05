import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { userPreferencesApi } from '../api';
import { DEFAULT_PREFERENCES, buildTheme, resolveMode } from './buildTheme';

const STORAGE_KEY = 'vbuilding.theme';
const ThemeSettingsContext = createContext(null);

/** Cached copy so the first paint already uses the right colours, before the API answers. */
function readCache() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) } : DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function ThemeSettingsProvider({ children }) {
  const [preferences, setPreferences] = useState(readCache);
  // Last values confirmed by the server; screens compare against this to detect unsaved edits.
  const [savedPreferences, setSavedPreferences] = useState(readCache);
  const [systemMode, setSystemMode] = useState(() => resolveMode('system'));
  const [saving, setSaving] = useState(false);

  // Follow the OS when the user picked "system".
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return undefined;
    const handler = (e) => setSystemMode(e.matches ? 'dark' : 'light');
    media.addEventListener('change', handler);
    return () => media.removeEventListener('change', handler);
  }, []);

  const apply = useCallback((next, markAsSaved = false) => {
    const merged = { ...DEFAULT_PREFERENCES, ...next };
    setPreferences(merged);
    if (markAsSaved) setSavedPreferences(merged);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    } catch {
      // Private mode or quota exceeded: the theme still applies for this session.
    }
    return merged;
  }, []);

  /** Loads the preferences stored on the server for the signed-in user. */
  const reload = useCallback(async () => {
    try {
      apply(await userPreferencesApi.get(), true);
    } catch {
      // Not signed in yet, or the API is unreachable: keep the cached values.
    }
  }, [apply]);

  const save = useCallback(
    async (next) => {
      setSaving(true);
      try {
        return apply(await userPreferencesApi.save(next), true);
      } finally {
        setSaving(false);
      }
    },
    [apply],
  );

  const reset = useCallback(async () => {
    setSaving(true);
    try {
      return apply(await userPreferencesApi.reset(), true);
    } finally {
      setSaving(false);
    }
  }, [apply]);

  const theme = useMemo(
    () => buildTheme(preferences),
    // systemMode is a dependency because "system" resolves differently when the OS flips.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [preferences, systemMode],
  );

  /** Drops back to the defaults locally; used on sign-out so the next user starts clean. */
  const resetToDefaults = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
    setSavedPreferences(DEFAULT_PREFERENCES);

    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing to clean up when storage is unavailable.
    }
  }, []);

  const value = useMemo(
    () => ({
      preferences,
      savedPreferences,
      resetToDefaults,
      setPreview: apply,
      save,
      reset,
      reload,
      saving,
      mode: theme.palette.mode,
    }),
    [
      preferences,
      savedPreferences,
      resetToDefaults,
      apply,
      save,
      reset,
      reload,
      saving,
      theme.palette.mode,
    ],
  );

  return (
    <ThemeSettingsContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeSettingsContext.Provider>
  );
}

// The hook is the context's public face and belongs next to its provider; the price is a full
// reload instead of a hot one when this file changes, which is rare.
// eslint-disable-next-line react-refresh/only-export-components
export function useThemeSettings() {
  const ctx = useContext(ThemeSettingsContext);
  if (!ctx) throw new Error('useThemeSettings must be used inside a ThemeSettingsProvider');
  return ctx;
}
