import { alpha, createTheme } from '@mui/material/styles';

export const ACCENT_COLORS = [
  { value: '#12b3a8', key: 'mint' },
  { value: '#1565c0', key: 'blue' },
  { value: '#2e7d32', key: 'green' },
  { value: '#6a1b9a', key: 'purple' },
  { value: '#ef6c00', key: 'orange' },
  { value: '#c62828', key: 'red' },
  { value: '#37474f', key: 'slate' },
];

export const DEFAULT_PREFERENCES = {
  themeMode: 'system',
  accentColor: '#12b3a8',
  density: 'comfortable',
  borderRadius: 14,
  fontSize: 14,
};

/** Resolves "system" against the OS setting so the rest of the app only deals with light/dark. */
export function resolveMode(themeMode) {
  if (themeMode !== 'system') return themeMode;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Builds the MUI theme from the user's preferences.
 * The look follows the product design: soft cards, generous radius, a tinted
 * page background and an accent colour used sparingly for actions and highlights.
 */
export function buildTheme(preferences) {
  const { accentColor, density, borderRadius, fontSize } = {
    ...DEFAULT_PREFERENCES,
    ...preferences,
  };
  const mode = resolveMode(preferences?.themeMode ?? DEFAULT_PREFERENCES.themeMode);
  const compact = density === 'compact';
  const isDark = mode === 'dark';

  const surface = surfaceColors(isDark);
  const { divider } = surface;

  return createTheme({
    palette: {
      mode,
      primary: { main: accentColor },
      secondary: { main: surface.secondary },
      success: { main: '#2e9e5b' },
      warning: { main: '#e8a33d' },
      error: { main: '#e2565a' },
      divider,
      background: { default: surface.canvas, paper: surface.paper },
      text: surface.text,
    },
    shape: { borderRadius },
    spacing: compact ? 6 : 8,
    typography: {
      fontFamily: 'Inter, Segoe UI, Roboto, Arial, sans-serif',
      fontSize,
      h4: { fontWeight: 700, letterSpacing: '-0.5px' },
      h5: { fontWeight: 700, letterSpacing: '-0.3px' },
      h6: { fontWeight: 600 },
      subtitle2: { fontWeight: 600 },
      overline: { letterSpacing: '0.6px', fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    shadows: buildSoftShadows(isDark),
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          // Slim, unobtrusive scrollbars that match the surface colours.
          '*::-webkit-scrollbar': { width: 10, height: 10 },
          '*::-webkit-scrollbar-thumb': {
            backgroundColor: surface.scrollbarThumb,
            borderRadius: 8,
            border: '2px solid transparent',
            backgroundClip: 'content-box',
          },
        },
      },
      MuiCard: {
        defaultProps: { elevation: 1 },
        styleOverrides: {
          root: {
            border: `1px solid ${divider}`,
            backgroundImage: 'none',
            borderRadius: borderRadius + 4,
          },
        },
      },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiTableContainer: {
        styleOverrides: {
          root: { border: `1px solid ${divider}`, borderRadius: borderRadius + 4 },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderColor: divider,
            paddingTop: compact ? 6 : 12,
            paddingBottom: compact ? 6 : 12,
          },
          head: {
            fontWeight: 700,
            whiteSpace: 'nowrap',
            color: surface.tableHeadText,
            backgroundColor: surface.tableHeadBackground,
          },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            '&:last-child td': { borderBottom: 0 },
            '&:hover': { backgroundColor: alpha(accentColor, isDark ? 0.08 : 0.04) },
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 999, paddingInline: 18 },
          sizeSmall: { paddingInline: 14 },
        },
      },
      MuiTextField: { defaultProps: { size: compact ? 'small' : 'medium' } },
      MuiOutlinedInput: { styleOverrides: { root: { borderRadius } } },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 600, borderRadius: 8 },
          sizeSmall: { height: 24 },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            marginInline: 10,
            marginBlock: 3,
            '&.Mui-selected': {
              backgroundColor: accentColor,
              color: '#ffffff',
              '& .MuiListItemIcon-root': { color: '#ffffff' },
              '&:hover': { backgroundColor: accentColor },
            },
          },
        },
      },
      MuiAccordion: {
        styleOverrides: {
          root: {
            border: `1px solid ${divider}`,
            borderRadius,
            '&:before': { display: 'none' },
          },
        },
      },
      MuiTooltip: { defaultProps: { arrow: true } },
      MuiAlert: { styleOverrides: { root: { borderRadius } } },
      MuiDialog: { styleOverrides: { paper: { borderRadius: borderRadius + 6 } } },
      MuiLinearProgress: { styleOverrides: { root: { borderRadius: 999 } } },
    },
  });
}

/** Every colour that depends only on light or dark, so the theme builder reads as one list. */
function surfaceColors(isDark) {
  if (isDark) {
    return {
      paper: '#161c24',
      canvas: '#0f141a',
      divider: alpha('#ffffff', 0.09),
      secondary: '#7dd3c8',
      text: { primary: '#e8eef2', secondary: alpha('#e8eef2', 0.62) },
      scrollbarThumb: alpha('#ffffff', 0.16),
      tableHeadText: alpha('#e8eef2', 0.7),
      tableHeadBackground: alpha('#ffffff', 0.03),
    };
  }

  return {
    paper: '#ffffff',
    canvas: '#f2f8f8',
    divider: alpha('#0f172a', 0.08),
    secondary: '#0e8f86',
    text: { primary: '#16202a', secondary: '#6b7a88' },
    scrollbarThumb: alpha('#0f172a', 0.16),
    tableHeadText: '#6b7a88',
    tableHeadBackground: alpha('#0f172a', 0.02),
  };
}

/**
 * MUI needs all 25 elevation entries. The design uses wide, very light shadows
 * instead of the default dark ones, so cards float without looking heavy.
 */
function buildSoftShadows(isDark) {
  const color = isDark ? '0,0,0' : '16,32,44';

  return [
    'none',
    `0 1px 2px rgba(${color},0.04), 0 8px 24px rgba(${color},${isDark ? 0.35 : 0.05})`,
    `0 1px 2px rgba(${color},0.05), 0 12px 28px rgba(${color},${isDark ? 0.4 : 0.07})`,
    ...Array.from(
      { length: 22 },
      (_, index) => `0 ${2 + index}px ${12 + index * 2}px rgba(${color},${isDark ? 0.42 : 0.09})`,
    ),
  ];
}
