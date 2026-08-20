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
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import ApartmentIcon from '@mui/icons-material/Apartment';
import BusinessIcon from '@mui/icons-material/Business';
import DashboardIcon from '@mui/icons-material/Dashboard';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import GroupsIcon from '@mui/icons-material/Groups';
import LanguageIcon from '@mui/icons-material/Language';
import LogoutIcon from '@mui/icons-material/Logout';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import PeopleIcon from '@mui/icons-material/People';
import SecurityIcon from '@mui/icons-material/Security';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { P } from '../api/permissions';
import { SUPPORTED_LANGUAGES } from '../i18n';
import { useAuth } from '../context/AuthContext';

const drawerWidth = 260;

// Menu entries hide themselves when the signed-in user lacks the permission.
const menuItems = [
  { labelKey: 'nav.dashboard', path: '/', icon: <DashboardIcon />, permission: null },
  { labelKey: 'nav.users', path: '/users', icon: <PeopleIcon />, permission: P.users.view },
  { labelKey: 'nav.roles', path: '/roles', icon: <SecurityIcon />, permission: P.roles.managePermissions },
  { labelKey: 'nav.buildings', path: '/buildings', icon: <ApartmentIcon />, permission: P.buildings.view },
  { labelKey: 'nav.apartments', path: '/apartments', icon: <MeetingRoomIcon />, permission: P.apartments.view },
  { labelKey: 'nav.residents', path: '/residents', icon: <GroupsIcon />, permission: P.residents.view },
  { labelKey: 'nav.vehicles', path: '/vehicles', icon: <DirectionsCarIcon />, permission: P.vehicles.view },
  { labelKey: 'nav.tenants', path: '/tenants', icon: <BusinessIcon />, permission: P.tenants.view },
];

export default function Layout() {
  const { t, i18n } = useTranslation();
  const { user, logout, can } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [anchorEl, setAnchorEl] = useState(null);
  const [langAnchorEl, setLangAnchorEl] = useState(null);

  const visibleItems = menuItems.filter((item) => !item.permission || can(item.permission));

  function handleLogout() {
    setAnchorEl(null);
    logout();
    navigate('/login', { replace: true });
  }

  function changeLanguage(code) {
    i18n.changeLanguage(code);
    setLangAnchorEl(null);
  }

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            {t('common.appName')}
          </Typography>

          {user?.tenantId && (
            <Chip label={t('dashboard.tenant')} size="small" sx={{ mr: 2, bgcolor: 'white' }} />
          )}

          <Tooltip title={t('common.language')}>
            <IconButton color="inherit" onClick={(e) => setLangAnchorEl(e.currentTarget)}>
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

          <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} color="inherit">
            <Avatar sx={{ width: 32, height: 32, bgcolor: 'secondary.main' }}>
              {(user?.name ?? user?.userName ?? '?')[0]?.toUpperCase()}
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
          [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: 'border-box' },
        }}
      >
        <Toolbar />
        <Box sx={{ overflow: 'auto' }}>
          <List>
            {visibleItems.map((item) => (
              <ListItemButton
                key={item.path}
                selected={location.pathname === item.path}
                onClick={() => navigate(item.path)}
              >
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText primary={t(item.labelKey)} />
              </ListItemButton>
            ))}
          </List>
        </Box>
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: 3, minHeight: '100vh', bgcolor: '#f5f6fa' }}>
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
