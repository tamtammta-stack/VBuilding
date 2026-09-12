import ApartmentIcon from '@mui/icons-material/Apartment';
import {
  Avatar,
  Box,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Toolbar,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { MENU_GROUPS, visibleItems } from './menuGroups';

const DRAWER_WIDTH = 268;

/**
 * The permanent navigation rail: brand, the menu the signed-in user is allowed to see, and their
 * account pinned to the bottom.
 *
 * It reads the router and the session itself rather than taking them as props, because there is
 * exactly one sidebar and it is always mounted inside the app shell.
 */
export default function Sidebar() {
  const { t } = useTranslation();
  const { user, can, hasFeature } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const displayName = user?.name || user?.userName || '';

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: {
          width: DRAWER_WIDTH,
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
        {MENU_GROUPS.map((group) => {
          const items = visibleItems(group, can, hasFeature);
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
                  <ListItemIcon sx={{ minWidth: 38 }}>
                    <item.icon />
                  </ListItemIcon>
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
  );
}
