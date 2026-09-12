import { Box, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import PermissionCard from './PermissionCard';

/** The permission groups of one user, each with its own "x of y enabled" counter. */
export default function PermissionGroupList({ permissions, editable }) {
  const { t } = useTranslation();
  const { groups, loading, isEnabled, isLocked, toggle } = permissions;

  const enabledCount = (group) =>
    group.permissions.filter((permission) => isEnabled(permission.name)).length;

  if (!loading && groups.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        {t('common.noData')}
      </Typography>
    );
  }

  return (
    <>
      {groups.map((group) => (
        <Box key={group.name} sx={{ mb: 3 }}>
          <Stack direction="row" alignItems="center" sx={{ mb: 1 }}>
            <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>
              {group.displayName}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t('permissions.enabledShort', {
                granted: enabledCount(group),
                total: group.permissions.length,
              })}
            </Typography>
          </Stack>

          <Stack
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 1.25,
            }}
          >
            {group.permissions.map((permission) => (
              <PermissionCard
                key={permission.name}
                permission={permission}
                locked={isLocked(permission.name)}
                enabled={isEnabled(permission.name)}
                editable={editable}
                onToggle={() => toggle(permission.name)}
              />
            ))}
          </Stack>
        </Box>
      ))}
    </>
  );
}
