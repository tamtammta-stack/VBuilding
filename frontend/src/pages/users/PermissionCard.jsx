import LockIcon from '@mui/icons-material/Lock';
import { Box, Paper, Switch, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import { grantingRoleOf } from '../../api';

/**
 * One permission. A permission that comes from a role is shown switched on and locked, with the
 * role named underneath: removing it here would write a grant the server then ignores.
 */
export default function PermissionCard({ permission, locked, enabled, editable, onToggle }) {
  const { t } = useTranslation();

  const grantingRole = grantingRoleOf(permission);
  const caption =
    locked && grantingRole ? t('permissions.fromRole', { role: grantingRole }) : permission.name;

  return (
    <Paper
      variant="outlined"
      sx={{
        p: 1.5,
        display: 'flex',
        alignItems: 'flex-start',
        gap: 1,
        borderColor: (theme) =>
          enabled ? alpha(theme.palette.primary.main, 0.35) : theme.palette.divider,
        bgcolor: (theme) => (enabled ? alpha(theme.palette.primary.main, 0.05) : 'transparent'),
      }}
    >
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="body2" fontWeight={600}>
          {permission.displayName}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ wordBreak: 'break-all' }}>
          {caption}
        </Typography>
      </Box>

      {locked ? (
        <Tooltip title={t('permissions.lockedHint')}>
          <LockIcon fontSize="small" color="disabled" sx={{ mt: 0.5 }} />
        </Tooltip>
      ) : (
        <Switch size="small" checked={enabled} disabled={!editable} onChange={onToggle} />
      )}
    </Paper>
  );
}
