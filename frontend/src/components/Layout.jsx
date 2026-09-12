import { Box, Toolbar } from '@mui/material';
import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useThemeSettings } from '../theme/ThemeSettingsContext';
import Sidebar from './layout/Sidebar';
import TopBar from './layout/TopBar';

/**
 * The shell every signed-in screen is rendered inside: app bar, navigation rail and the routed
 * content between them.
 */
export default function Layout() {
  const { user } = useAuth();
  const { reload } = useThemeSettings();

  // The preferences live on the server, so pull them once the user is known.
  useEffect(() => {
    if (user) reload();
  }, [user, reload]);

  return (
    <Box sx={{ display: 'flex' }}>
      <TopBar />
      <Sidebar />

      <Box
        component="main"
        sx={{ flexGrow: 1, p: 3, minHeight: '100vh', bgcolor: 'background.default' }}
      >
        {/* Spacer so the content starts below the fixed app bar */}
        <Toolbar />
        <Outlet />
      </Box>
    </Box>
  );
}
