import { Card, CardContent, Chip, Grid, Stack, Typography } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { t } = useTranslation();
  const { user, roles, permissions } = useAuth();

  return (
    <Stack spacing={3}>
      <Typography variant="h5" fontWeight={700}>
        {t('dashboard.greeting', { name: user?.name ?? user?.userName })}
      </Typography>

      <Grid container spacing={2}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">
                {t('dashboard.scope')}
              </Typography>
              <Typography variant="h6">
                {user?.tenantId ? t('dashboard.tenant') : t('dashboard.host')}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">
                {t('dashboard.roles')}
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                {roles.map((role) => (
                  <Chip
                    key={role}
                    label={role}
                    color={role === 'admin' ? 'error' : 'primary'}
                    size="small"
                  />
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">
                {t('dashboard.permissionCount')}
              </Typography>
              <Typography variant="h6">{permissions.length}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card>
        <CardContent>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            {t('dashboard.currentPermissions')}
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {permissions.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                {t('dashboard.noPermissions')}
              </Typography>
            )}
            {permissions.map((permission) => (
              <Chip key={permission} label={permission} size="small" variant="outlined" />
            ))}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
