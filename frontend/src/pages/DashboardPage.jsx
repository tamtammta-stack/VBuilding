import { Card, CardContent, Chip, Grid, Stack, Typography } from '@mui/material';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user, roles, permissions } = useAuth();

  return (
    <Stack spacing={3}>
      <Typography variant="h5" fontWeight={700}>
        Xin chào, {user?.name ?? user?.userName}
      </Typography>

      <Grid container spacing={2}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">
                Phạm vi
              </Typography>
              <Typography variant="h6">{user?.tenantId ? 'Tenant' : 'Host (toàn hệ thống)'}</Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">
                Vai trò
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                {roles.map((r) => (
                  <Chip key={r} label={r} color={r === 'admin' ? 'error' : 'primary'} size="small" />
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="overline" color="text.secondary">
                Số quyền được cấp
              </Typography>
              <Typography variant="h6">{permissions.length}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card>
        <CardContent>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Quyền hiện tại
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {permissions.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                Tài khoản chưa được cấp quyền nào.
              </Typography>
            )}
            {permissions.map((p) => (
              <Chip key={p} label={p} size="small" variant="outlined" />
            ))}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
