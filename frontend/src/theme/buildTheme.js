import { createTheme } from '@mui/material/styles';

export const ACCENT_COLORS = [
  { value: '#1565c0', key: 'blue' },
  { value: '#00897b', key: 'teal' },
  { value: '#2e7d32', key: 'green' },
  { value: '#6a1b9a', key: 'purple' },
  { value: '#ef6c00', key: 'orange' },
  { value: '#c62828', key: 'red' },
  { value: '#37474f', key: 'slate' },
];

export const DEFAULT_PREFERENCES = {
  themeMode: 'system',
  accentColor: '#1565c0',
  density: 'comfortable',
  borderRadius: 8,
  fontSize: 14,
};

/** Resolves "system" against the OS setting so the rest of the app only deals with light/dark. */
export function resolveMode(themeMode) {
  if (themeMode !== 'system') return themeMode;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Builds the MUI theme from the user's preferences.
 * Every screen reads colours from the theme, so nothing needs to know about dark mode.
 */
export function buildTheme(preferences) {
  const { accentColor, density, borderRadius, fontSize } = { ...DEFAULT_PREFERENCES, ...preferences };
  const mode = resolveMode(preferences?.themeMode ?? DEFAULT_PREFERENCES.themeMode);
  const compact = density === 'compact';
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode,
      primary: { main: accentColor },
      secondary: { main: '#ef6c00' },
      background: isDark
        ? { default: '#12161c', paper: '#1a2027' }
        : { default: '#f4f6fa', paper: '#ffffff' },
    },
    shape: { borderRadius },
    spacing: compact ? 6 : 8,
    typography: {
      fontFamily: 'Inter, Segoe UI, Roboto, Arial, sans-serif',
      fontSize,
      h5: { fontWeight: 700 },
      h6: { fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: ({ theme }) => ({
            border: `1px solid ${theme.palette.divider}`,
            backgroundImage: 'none',
          }),
        },
      },
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiTableCell: {
        styleOverrides: {
          root: { paddingTop: compact ? 4 : 10, paddingBottom: compact ? 4 : 10 },
          head: ({ theme }) => ({
            fontWeight: 700,
            whiteSpace: 'nowrap',
            backgroundColor: theme.palette.mode === 'dark' ? '#212a34' : '#eef1f6',
          }),
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: ({ theme }) => ({
            '&:last-child td': { borderBottom: 0 },
            '&:hover': { backgroundColor: theme.palette.action.hover },
          }),
        },
      },
      MuiButton: { defaultProps: { disableElevation: true } },
      MuiTextField: { defaultProps: { size: compact ? 'small' : 'medium' } },
      MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
      MuiListItemButton: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: theme.shape.borderRadius,
            marginInline: 8,
            marginBlock: 2,
          }),
        },
      },
      MuiTooltip: { defaultProps: { arrow: true } },
    },
  });
}
