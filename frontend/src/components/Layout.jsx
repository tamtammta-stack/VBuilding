import {
  AppBar,
  Avatar,
  Box,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import ApartmentIcon from '@mui/icons-material/Apartment';
import BusinessIcon from '@mui/icons-material/Business';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import DashboardIcon from '@mui/icons-material/Dashboard';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import GroupsIcon from '@mui/icons-material/Groups';
import LanguageIcon from '@mui/icons-material/Language';
import LightModeIcon from '@mui/icons-material/LightMode';
import LogoutIcon from '@mui/icons-material/Logout';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import PeopleIcon from '@mui/icons-material/People';
import SecurityIcon from '@mui/icons-material/Security';
import SettingsIcon from '@mui/icons-material/Settings';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { P } from '../api/permissions';
import { SUPPORTED_LANGUAGES } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { useThemeSettings } from '../theme/ThemeSettingsContext';

const drawerWidth = 264;

// Menu entries hide themselves when the signed-in user lacks the permission.
const menuGroups = [
  {
    key: 'operations',
    items: [
      { labelKey: 'nav.dashboard', path: '/', icon: <DashboardIcon />, permission: null },
      { labelKey: 'nav.buildings', path: '/buildings', icon: <ApartmentIcon />, permission: P.buildings.view },
      { labelKey: 'nav.apartments', path: '/apartments', icon: <MeetingRoomIcon />, permission: P.apartments.view },
      { labelKey: 'nav.residents', path: '/residents', icon: <GroupsIcon />, permission: P.residents.view },
      { labelKey: 'nav.vehicles', path: '/vehicles', icon: <DirectionsCarIcon />, permission: P.vehicles.view },
    ],
  },
  {
    key: 'administration',
    items: [
      { labelKey: 'nav.users', path: '/users', icon: <PeopleIcon />, permission: P.users.view },
      { labelKey: 'nav.roles', path: '/roles', icon: <SecurityIcon />, permission: P.roles.view },
      { labelKey: 'nav.tenants', path: '/tenants', icon: <BusinessIcon />, permission: P.tenants.view },
      { labelKey: 'nav.settings', path: '/settings', icon: <SettingsIcon />, permission: null },
    ],
  },
];

export default function Layout() {
  const { t, i18n } = useTranslation();
  const { user, logout, can } = useAuth();
  const { preferences, setPreview, save, mode, reload } = useThemeSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const [anchorEl, setAnchorEl] = useState(null);
  const [langAnchorEl, setLangAnchorEl] = useState(null);

  // The preferences live on the server, so pull them once the user is known.
  useEffect(() => {
    if (user) reload();
  }, [user, reload]);

  function handleLogout() {
    setAnchorEl(null);
    logout();
    navigate('/login', { replace: true });
  }

  function changeLanguage(code) {
    i18n.changeLanguage(code);
    setLangAnchorEl(null);
  }

  /** Quick light/dark switch in the toolbar; persists straight away. */
  function toggleMode() {
    const next = { ...preferences, themeMode: mode === 'dark' ? 'light' : 'dark' };
    setPreview(next);
    save(next).catch(() => {});
  }

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        color="inherit"
        elevation={0}
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            {t('common.appName')}
          </Typography>

          {user?.tenantId && (
            <Chip label={t('dashboard.tenant')} size="small" color="primary" sx={{ mr: 2 }} />
          )}

          <Tooltip title={t(mode === 'dark' ? 'settings.mode.light' : 'settings.mode.dark')}>
            <IconButton onClick={toggleMode}>
              {mode === 'dark' ? <LightModeIcon /> : <DarkModeIcon />}
            </IconButton>
          </Tooltip>

          <Tooltip title={t('common.language')}>
            <IconButton onClick={(e) => setLangAnchorEl(e.currentTarget)}>
              <LanguageIcon />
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
                onClick={() => changeLanguage(language.code)}
              >
                {language.label}
              </MenuItem>
            ))}
          </Menu>

          <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ ml: 0.5 }}>
            <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main' }}>
              {(user?.name || user?.userName || '?')[0].toUpperCase()}
            </Avatar>
          </IconButton>

          <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
            <MenuItem disabled>
              <Box>
                <Typography variant="body2" fontWeight={600}>
                  {user?.name ?? user?.userName}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {user?.roles?.join(', ')}
                </Typography>
              </Box>
            </MenuItem>
            <Divider />
            <MenuItem
              onClick={() => {
                setAnchorEl(null);
                navigate('/settings');
              }}
            >
              <ListItemIcon>
                <SettingsIcon fontSize="small" />
              </ListItemIcon>
              {t('nav.settings')}
            </MenuItem>
            <MenuItem
              onClick={() => {
                setAnchorEl(null);
                navigate('/change-password');
              }}
            >
              {t('common.changePassword')}
            </MenuItem>
            <MenuItem onClick={handleLogout}>
              <ListItemIcon>
                <LogoutIcon fontSize="small" />
              </ListItemIcon>
              {t('common.logout')}
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: {
            width: drawerWidth,
            boxSizing: 'border-box',
            borderRight: 1,
            borderColor: 'divider',
          },
        }}
      >
        <Toolbar />
        <Box sx={{ overflow: 'auto', py: 1 }}>
          {menuGroups.map((group) => {
            const items = group.items.filter((item) => !item.permission || can(item.permission));
            if (items.length === 0) return null;

            return (
              <List
                key={group.key}
                dense
                subheader={
                  <ListSubheader disableSticky sx={{ bgcolor: 'transparent', fontWeight: 700 }}>
                    {t(`nav.section.${group.key}`)}
                  </ListSubheader>
                }
              >
                {items.map((item) => (
                  <ListItemButton
                    key={item.path}
                    selected={location.pathname === item.path}
                    onClick={() => navigate(item.path)}
                  >
                    <ListItemIcon sx={{ minWidth: 40 }}>{item.icon}</ListItemIcon>
                    <ListItemText primary={t(item.labelKey)} />
                  </ListItemButton>
                ))}
              </List>
            );
          })}
        </Box>
      </Drawer>

      <Box
        component="main"
        sx={{ flexGrow: 1, p: 3, minHeight: '100vh', bgcolor: 'background.default' }}
      >
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
