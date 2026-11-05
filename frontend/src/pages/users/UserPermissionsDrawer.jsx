import CloseIcon from '@mui/icons-material/Close';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import UserAvatar from '../../components/UserAvatar';
import { roleLabel, sortRoleNames } from '../../utils/roles';
import PermissionGroupList from './PermissionGroupList';
import PermissionQuickActions from './PermissionQuickActions';
import { useUserPermissions } from './useUserPermissions';

/**
 * Per-user permission editor. ABP resolves a user's permissions from both their roles and their
 * own grants; only the second kind is editable here, which `useUserPermissions` takes care of.
 *
 * `onClose(saved)` tells the screen whether anything was written, so it can show a confirmation.
 */
export default function UserPermissionsDrawer({
  open,
  user,
  onClose,
  users = [],
  editable = true,
}) {
  const { t } = useTranslation();
  const permissions = useUserPermissions({ user, open });

  // The drawer stays mounted while it animates closed, so there may be no user to show.
  const subject = user ?? {};
  const displayName = subject.name || subject.userName;

  const close = () => onClose(false);

  async function handleSave() {
    if (await permissions.save()) onClose(true);
  }

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={close}
      PaperProps={{ sx: { width: { xs: '100%', sm: 560 } } }}
    >
      {permissions.loading && <LinearProgress />}

      <Stack sx={{ height: '100%' }}>
        <Stack direction="row" alignItems="flex-start" spacing={2} sx={{ p: 3, pb: 2 }}>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h6">{t('permissions.drawerTitle')}</Typography>
            <Typography variant="body2" color="text.secondary">
              {t('permissions.drawerSubtitle')}
            </Typography>
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ pt: 1, whiteSpace: 'nowrap' }}>
            {t('permissions.enabledCount', {
              granted: permissions.effectiveCount,
              total: permissions.allPermissions.length,
            })}
          </Typography>
          <IconButton size="small" onClick={close}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>

        <Box sx={{ px: 3, pb: 2 }}>
          <Paper variant="outlined" sx={{ p: 2, display: 'flex', gap: 2, alignItems: 'center' }}>
            <UserAvatar name={displayName} size={44} />
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography fontWeight={700} noWrap>
                {displayName}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap display="block">
                {subject.email}
              </Typography>
              <Stack direction="row" spacing={0.5} sx={{ mt: 0.5 }} flexWrap="wrap" useFlexGap>
                {sortRoleNames(subject.roleNames ?? []).map((role) => (
                  <Chip
                    key={role}
                    label={roleLabel(t, role)}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                ))}
              </Stack>
            </Box>
          </Paper>
        </Box>

        {permissions.error && (
          <Alert severity="error" sx={{ mx: 3, mb: 2 }} onClose={permissions.clearError}>
            {permissions.error}
          </Alert>
        )}

        {editable && (
          <PermissionQuickActions permissions={permissions} users={users} excludeId={subject.id} />
        )}

        <Divider />

        <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 3, py: 2 }}>
          <PermissionGroupList permissions={permissions} editable={editable} />
        </Box>

        <Divider />

        <Stack direction="row" spacing={1.5} sx={{ p: 2.5 }}>
          <Button fullWidth variant="outlined" onClick={close}>
            {t('common.cancel')}
          </Button>
          <Button
            fullWidth
            variant="contained"
            disabled={!editable || !permissions.isDirty || permissions.saving}
            onClick={handleSave}
          >
            {t('common.save')}
          </Button>
        </Stack>
      </Stack>
    </Drawer>
  );
}
