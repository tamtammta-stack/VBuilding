import { Box, Card, CardContent, Chip, Grid, LinearProgress, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import ApartmentIcon from '@mui/icons-material/Apartment';
import PaidIcon from '@mui/icons-material/Paid';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import GroupsIcon from '@mui/icons-material/Groups';
import MeetingRoomIcon from '@mui/icons-material/MeetingRoom';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../api/client';
import PageHeader from '../components/PageHeader';
import StatCard from '../components/StatCard';
import { formatCompact, formatCurrency } from '../api/enums';
import { P } from '../api/permissions';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { t } = useTranslation();
  const { user, roles, permissions, can } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();

  const [stats, setStats] = useState({});
  const [revenue, setRevenue] = useState([]);

  useEffect(() => {
    let mounted = true;

    async function loadStats() {
      const next = {};
      try {
        if (can(P.buildings.view)) {
          const { data } = await api.get('/api/app/building');
          const items = data.items ?? [];
          next.buildings = items.length;
          next.apartments = items.reduce((sum, b) => sum + (b.apartmentCount ?? 0), 0);
        }
        if (can(P.apartments.view)) {
          // MaxResultCount 1 keeps the payload tiny; only totalCount is needed.
          const { data } = await api.get('/api/app/apartment', { params: { MaxResultCount: 1, Status: 1 } });
          next.occupied = data.totalCount;
        }
        if (can(P.residents.view)) {
          const { data } = await api.get('/api/app/resident', { params: { MaxResultCount: 1 } });
          next.residents = data.totalCount;
        }
        if (can(P.vehicles.view)) {
          const { data } = await api.get('/api/app/vehicle', { params: { MaxResultCount: 1 } });
          next.vehicles = data.totalCount;
        }
        if (can(P.reports.view)) {
          const { data } = await api.get('/api/app/report/overview', {
            params: { year: new Date().getFullYear() },
          });
          next.collected = data.collectedRevenue;
          next.outstanding = data.outstandingRevenue;
          next.collectionRate = data.collectionRate;

          // Only the last six months are worth showing on the dashboard.
          const month = new Date().getMonth() + 1;
          if (mounted) {
            setRevenue(
              (data.monthlyRevenue ?? [])
                // Six most recent months, without dropping to a single point early in the year.
                .filter((row) => (month - row.month + 12) % 12 < 6)
                .map((row) => ({
                  label: String(row.month).padStart(2, '0'),
                  total: row.totalAmount,
                  collected: row.collectedAmount,
                })),
            );
          }
        }
      } catch {
        // Dashboard tiles are best-effort; a failure just leaves them empty.
      }
      if (mounted) setStats(next);
    }

    loadStats();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const occupancy =
    stats.apartments > 0 ? Math.round(((stats.occupied ?? 0) / stats.apartments) * 100) : null;

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('dashboard.greeting', { name: user?.name ?? user?.userName })}
        subtitle={t('dashboard.subtitle')}
      />

      <Grid container spacing={2}>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            icon={<ApartmentIcon />}
            color="primary"
            label={t('dashboard.buildings')}
            value={stats.buildings}
            onClick={can(P.buildings.view) ? () => navigate('/buildings') : undefined}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            icon={<MeetingRoomIcon />}
            color="secondary"
            label={t('dashboard.apartments')}
            value={stats.apartments}
            onClick={can(P.apartments.view) ? () => navigate('/apartments') : undefined}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            icon={<GroupsIcon />}
            color="success"
            label={t('dashboard.residents')}
            value={stats.residents}
            onClick={can(P.residents.view) ? () => navigate('/residents') : undefined}
          />
        </Grid>
        <Grid item xs={12} sm={6} lg={3}>
          <StatCard
            icon={<DirectionsCarIcon />}
            color="warning"
            label={t('dashboard.vehicles')}
            value={stats.vehicles}
            onClick={can(P.vehicles.view) ? () => navigate('/vehicles') : undefined}
          />
        </Grid>
      </Grid>

      {can(P.reports.view) && (
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <StatCard
              icon={<PaidIcon />}
              color="success"
              label={t('fees.summaryCollected')}
              value={formatCurrency(stats.collected ?? 0)}
              hint={t('fees.collectionRate', { rate: stats.collectionRate ?? 0 })}
              onClick={() => navigate('/fees')}
            />
          </Grid>
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Typography variant="subtitle2" gutterBottom>
                  {t('reports.monthlyRevenue')}
                </Typography>
                <Box sx={{ height: 210 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenue}>
                      <defs>
                        <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={theme.palette.primary.main} stopOpacity={0.35} />
                          <stop offset="100%" stopColor={theme.palette.primary.main} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={theme.palette.divider} vertical={false} />
                      <XAxis dataKey="label" stroke={theme.palette.text.secondary} fontSize={12} />
                      <YAxis
                        stroke={theme.palette.text.secondary}
                        fontSize={12}
                        width={60}
                        tickFormatter={formatCompact}
                      />
                      <ChartTooltip
                        formatter={(value) => formatCurrency(value)}
                        contentStyle={{
                          background: theme.palette.background.paper,
                          border: `1px solid ${theme.palette.divider}`,
                          borderRadius: 12,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="collected"
                        name={t('reports.collected')}
                        stroke={theme.palette.primary.main}
                        strokeWidth={2}
                        fill="url(#revenueFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      <Grid container spacing={2}>
        {occupancy !== null && (
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="subtitle2" gutterBottom>
                  {t('dashboard.occupancy')}
                </Typography>
                <Stack direction="row" spacing={2} alignItems="center">
                  <Typography variant="h4">{occupancy}%</Typography>
                  <Box sx={{ flexGrow: 1 }}>
                    <LinearProgress
                      variant="determinate"
                      value={occupancy}
                      sx={{ height: 10, borderRadius: 5 }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      {t('dashboard.occupancyHint', {
                        occupied: stats.occupied ?? 0,
                        total: stats.apartments ?? 0,
                      })}
                    </Typography>
                  </Box>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        )}

        <Grid item xs={12} md={occupancy !== null ? 6 : 12}>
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
                    color={role === 'admin' ? 'error' : 'primary'}
                  />
                ))}
                <Chip
                  size="small"
                  variant="outlined"
                  label={`${t('dashboard.permissionCount')}: ${permissions.length}`}
                />
              </Stack>
              <Typography variant="caption" color="text.secondary">
                {user?.tenantId ? t('dashboard.tenant') : t('dashboard.host')}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  );
}
