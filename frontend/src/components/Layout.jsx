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
import { alpha } from '@mui/material/styles';
import ApartmentIcon from '@mui/icons-material/Apartment';
import AssessmentIcon from '@mui/icons-material/Assessment';
import BuildIcon from '@mui/icons-material/Build';
import BusinessIcon from '@mui/icons-material/Business';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import DashboardIcon from '@mui/icons-material/Dashboard';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import GroupsIcon from '@mui/icons-material/Groups';
import LanguageIcon from '@mui/icons-material/Language';
import LightModeIcon from '@mui/icons-material/LightMode';
import LogoutIcon from '@mui/icons-material/Logout';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import PeopleIcon from '@mui/icons-material/People';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import SecurityIcon from '@mui/icons-material/Security';
import SettingsIcon from '@mui/icons-material/Settings';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { P } from '../api/permissions';
import { SUPPORTED_LANGUAGES } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { useThemeSettings } from '../theme/ThemeSettingsContext';

const drawerWidth = 268;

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
      { labelKey: 'nav.fees', path: '/fees', icon: <ReceiptLongIcon />, permission: P.invoices.view },
      { labelKey: 'nav.maintenance', path: '/maintenance', icon: <BuildIcon />, permission: P.maintenance.view },
      { labelKey: 'nav.reports', path: '/reports', icon: <AssessmentIcon />, permission: P.reports.view },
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

  /** Quick light/dark switch in the toolbar; persists straight away. */
  function toggleMode() {
    const next = { ...preferences, themeMode: mode === 'dark' ? 'light' : 'dark' };
    setPreview(next);
    save(next).catch(() => {});
  }

  const displayName = user?.name || user?.userName || '';

  return (
    <Box sx={{ display: 'flex' }}>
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

      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: {
            width: drawerWidth,
            boxSizing: 'border-box',
            border: 0,
            bgcolor: 'background.paper',
            borderRight: 1,
            borderColor: 'divider',
          },
        }}
      >
        {/* Spacer so the brand block starts below the fixed app bar */}
        <Toolbar />

        {/* Brand block */}
        <Box sx={{ px: 2.5, py: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2.5,
              display: 'grid',
              placeItems: 'center',
              color: 'primary.main',
              bgcolor: (theme) => alpha(theme.palette.primary.main, 0.14),
            }}
          >
            <ApartmentIcon />
          </Box>
          <Box>
            <Typography variant="subtitle1" fontWeight={800} lineHeight={1.1}>
              VBuilding
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t('common.tagline')}
            </Typography>
          </Box>
        </Box>

        <Divider />

        <Box sx={{ overflow: 'auto', flexGrow: 1, py: 1 }}>
          {menuGroups.map((group) => {
            const items = group.items.filter((item) => !item.permission || can(item.permission));
            if (items.length === 0) return null;

            return (
              <List
                key={group.key}
                dense
                subheader={
                  <ListSubheader
                    disableSticky
                    sx={{ bgcolor: 'transparent', fontWeight: 700, fontSize: 11, letterSpacing: 1 }}
                  >
                    {t(`nav.section.${group.key}`).toUpperCase()}
                  </ListSubheader>
                }
              >
                {items.map((item) => (
                  <ListItemButton
                    key={item.path}
                    selected={location.pathname === item.path}
                    onClick={() => navigate(item.path)}
                  >
                    <ListItemIcon sx={{ minWidth: 38 }}>{item.icon}</ListItemIcon>
                    <ListItemText
                      primary={t(item.labelKey)}
                      primaryTypographyProps={{ fontWeight: 600 }}
                    />
                  </ListItemButton>
                ))}
              </List>
            );
          })}
        </Box>

        {/* Account card pinned to the bottom, like the reference design */}
        <Box sx={{ p: 2 }}>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              p: 1.5,
              borderRadius: 3,
              bgcolor: (theme) => alpha(theme.palette.primary.main, 0.08),
            }}
          >
            <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main' }}>
              {(displayName || '?')[0].toUpperCase()}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={600} noWrap>
                {displayName}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap display="block">
                {user?.email}
              </Typography>
            </Box>
          </Box>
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
