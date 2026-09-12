import { Card, CardContent, Chip, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';

/** Roles are seeded names, not translatable text, so `admin` is recognised by its name. */
const ADMIN_ROLE = 'admin';

/**
 * What the signed-in account is allowed to do, which explains why the tiles above it differ from
 * one colleague to the next.
 */
export default function AccessSummaryCard({ roles, permissionCount, isTenant }) {
  const { t } = useTranslation();

  return (
    <Card sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="subtitle2" gutterBottom>
          {t('dashboard.yourAccess')}
        </Typography>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
          {roles.map((role) => (
            <Chip
              key={role}
              label={role}
              size="small"
              color={role === ADMIN_ROLE ? 'error' : 'primary'}
            />
          ))}
          <Chip
            size="small"
            variant="outlined"
            label={`${t('dashboard.permissionCount')}: ${permissionCount}`}
          />
        </Stack>

        <Typography variant="caption" color="text.secondary">
          {isTenant ? t('dashboard.tenant') : t('dashboard.host')}
        </Typography>
      </CardContent>
    </Card>
  );
}
