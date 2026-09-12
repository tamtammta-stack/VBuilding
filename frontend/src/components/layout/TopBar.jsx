import DarkModeIcon from '@mui/icons-material/DarkMode';
import LanguageIcon from '@mui/icons-material/Language';
import LightModeIcon from '@mui/icons-material/LightMode';
import LogoutIcon from '@mui/icons-material/Logout';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import SettingsIcon from '@mui/icons-material/Settings';
import {
  AppBar,
  Avatar,
  Box,
  Chip,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SUPPORTED_LANGUAGES } from '../../i18n';
import { useThemeSettings } from '../../theme/ThemeSettingsContext';

/**
 * The fixed app bar: the shortcuts that belong to the session rather than to a screen — light or
 * dark, language, notifications and the account menu.
 */
export default function TopBar() {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const { preferences, setPreview, save, mode } = useThemeSettings();
  const navigate = useNavigate();

  const [anchorEl, setAnchorEl] = useState(null);
  const [langAnchorEl, setLangAnchorEl] = useState(null);

  function handleLogout() {
    setAnchorEl(null);
    logout();
    navigate('/login', { replace: true });
  }

  function openScreen(path) {
    setAnchorEl(null);
    navigate(path);
  }

  /**
   * The quick light/dark switch persists straight away: it is a preference like any other, and a
   * failure to store it is not worth interrupting the user over — the theme has already changed.
   */
  function toggleMode() {
    const next = { ...preferences, themeMode: mode === 'dark' ? 'light' : 'dark' };
    setPreview(next);
    save(next).catch(() => {});
  }

  const displayName = user?.name || user?.userName || '';

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 1,
        bgcolor: (theme) => alpha(theme.palette.background.paper, 0.85),
        backdropFilter: 'blur(8px)',
        color: 'text.primary',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Toolbar>
        <Box sx={{ flexGrow: 1 }} />

        {user?.tenantId && (
          <Chip label={t('dashboard.tenant')} size="small" color="primary" sx={{ mr: 1 }} />
        )}

        <Tooltip title={t(mode === 'dark' ? 'settings.mode.light' : 'settings.mode.dark')}>
          <IconButton onClick={toggleMode} color="inherit">
            {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
          </IconButton>
        </Tooltip>

        <Tooltip title={t('common.language')}>
          <IconButton onClick={(e) => setLangAnchorEl(e.currentTarget)} color="inherit">
            <LanguageIcon />
          </IconButton>
        </Tooltip>

        <Tooltip title={t('common.notifications')}>
          <IconButton color="inherit">
            <NotificationsNoneIcon />
          </IconButton>
        </Tooltip>

        <Menu
          anchorEl={langAnchorEl}
          open={Boolean(langAnchorEl)}
          onClose={() => setLangAnchorEl(null)}
        >
          {SUPPORTED_LANGUAGES.map((language) => (
            <MenuItem
              key={language.code}
              selected={i18n.resolvedLanguage === language.code}
              onClick={() => {
                i18n.changeLanguage(language.code);
                setLangAnchorEl(null);
              }}
            >
              {language.label}
            </MenuItem>
          ))}
        </Menu>

        <Box
          onClick={(e) => setAnchorEl(e.currentTarget)}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            ml: 1,
            px: 1,
            py: 0.5,
            borderRadius: 999,
            cursor: 'pointer',
            '&:hover': { bgcolor: 'action.hover' },
          }}
        >
          <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main' }}>
            {(displayName || '?')[0].toUpperCase()}
          </Avatar>
          <Box sx={{ display: { xs: 'none', sm: 'block' }, lineHeight: 1.1 }}>
            <Typography variant="body2" fontWeight={600}>
              {displayName}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {user?.roles?.[0]}
            </Typography>
          </Box>
        </Box>

        <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
          <MenuItem onClick={() => openScreen('/settings')}>
            <ListItemIcon>
              <SettingsIcon fontSize="small" />
            </ListItemIcon>
            {t('nav.settings')}
          </MenuItem>
          <MenuItem onClick={() => openScreen('/change-password')}>
            {t('common.changePassword')}
          </MenuItem>
          <Divider />
          <MenuItem onClick={handleLogout}>
            <ListItemIcon>
              <LogoutIcon fontSize="small" />
            </ListItemIcon>
            {t('common.logout')}
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
