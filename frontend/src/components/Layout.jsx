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
  Typography,
} from '@mui/material';
import ApartmentIcon from '@mui/icons-material/Apartment';
import BusinessIcon from '@mui/icons-material/Business';
import DashboardIcon from '@mui/icons-material/Dashboard';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import GroupsIcon from '@mui/icons-material/Groups';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import LogoutIcon from '@mui/icons-material/Logout';
import PeopleIcon from '@mui/icons-material/People';
import SecurityIcon from '@mui/icons-material/Security';
import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

const drawerWidth = 260;

// Menu tự ẩn/hiện theo permission của tài khoản đang đăng nhập.
const menuItems = [
  { label: 'Tổng quan', path: '/', icon: <DashboardIcon />, permission: null },
  { label: 'Người dùng', path: '/users', icon: <PeopleIcon />, permission: P.users.view },
  { label: 'Vai trò & quyền', path: '/roles', icon: <SecurityIcon />, permission: P.roles.managePermissions },
  { label: 'Tòa nhà', path: '/buildings', icon: <ApartmentIcon />, permission: P.buildings.view },
  { label: 'Căn hộ', path: '/apartments', icon: <MeetingRoomIcon />, permission: P.apartments.view },
  { label: 'Cư dân', path: '/residents', icon: <GroupsIcon />, permission: P.residents.view },
  { label: 'Xe', path: '/vehicles', icon: <DirectionsCarIcon />, permission: P.vehicles.view },
  { label: 'Tenant (SaaS)', path: '/tenants', icon: <BusinessIcon />, permission: P.tenants.view },
];

export default function Layout() {
  const { user, logout, can } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [anchorEl, setAnchorEl] = useState(null);

  const visibleItems = menuItems.filter((item) => !item.permission || can(item.permission));

  function handleLogout() {
    setAnchorEl(null);
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            VBuilding — Hệ thống quản lý tòa nhà
          </Typography>

          {user?.tenantId && (
            <Chip label="Tenant" color="default" size="small" sx={{ mr: 2, bgcolor: 'white' }} />
          )}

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
            <MenuItem onClick={() => { setAnchorEl(null); navigate('/change-password'); }}>
              Đổi mật khẩu
            </MenuItem>
            <MenuItem onClick={handleLogout}>
              <ListItemIcon>
                <LogoutIcon fontSize="small" />
              </ListItemIcon>
              Đăng xuất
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
                <ListItemText primary={item.label} />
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
