import { Grid, Stack } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { P } from '../../api/permissions';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import AccessSummaryCard from './AccessSummaryCard';
import DashboardStatCards from './DashboardStatCards';
import { occupancyRate } from './dashboardStats';
import OccupancyCard from './OccupancyCard';
import PlanUsageCard from './PlanUsageCard';
import RevenueSection from './RevenueSection';
import { useDashboardData } from './useDashboardData';

/** Landing screen: the counts, the money and the access of whoever just signed in. */
export default function DashboardPage() {
  const { t } = useTranslation();
  const { user, roles, permissions, can } = useAuth();
  const navigate = useNavigate();

  const { stats, revenue } = useDashboardData();
  const occupancy = occupancyRate(stats);

  // A tile only becomes a link when the screen behind it would let the user in; the route guard
  // would otherwise answer the click with an access-denied page.
  const openIfAllowed = (permission, path) => (can(permission) ? () => navigate(path) : undefined);

  const links = {
    projects: openIfAllowed(P.projects.view, '/projects'),
    buildings: openIfAllowed(P.buildings.view, '/buildings'),
    apartments: openIfAllowed(P.apartments.view, '/apartments'),
    residents: openIfAllowed(P.residents.view, '/residents'),
    vehicles: openIfAllowed(P.vehicles.view, '/vehicles'),
  };

  return (
    <Stack spacing={2}>
      <PageHeader
        title={t('dashboard.greeting', { name: user?.name ?? user?.userName })}
        subtitle={t('dashboard.subtitle')}
      />

      <DashboardStatCards stats={stats} links={links} />

      {/* Renders nothing for the host, which is not on a plan and has no ceiling to show. */}
      <PlanUsageCard />

      {can(P.reports.view) && (
        <RevenueSection stats={stats} revenue={revenue} onOpenFees={() => navigate('/fees')} />
      )}

      <Grid container spacing={2}>
        {occupancy !== null && (
          <Grid item xs={12} md={6}>
            <OccupancyCard
              rate={occupancy}
              occupied={stats.occupied ?? 0}
              total={stats.apartments ?? 0}
            />
          </Grid>
        )}

        <Grid item xs={12} md={occupancy !== null ? 6 : 12}>
          <AccessSummaryCard
            roles={roles}
            permissionCount={permissions.length}
            isTenant={Boolean(user?.tenantId)}
          />
        </Grid>
      </Grid>
    </Stack>
  );
}
