import PaidIcon from '@mui/icons-material/Paid';
import { Grid } from '@mui/material';
import { useTranslation } from 'react-i18next';
import StatCard from '../../components/StatCard';
import { formatCurrency } from '../../utils/format';
import RevenueTrendChart from './RevenueTrendChart';

/**
 * The money half of the dashboard: what has been collected this year next to the trend behind it.
 * The page only renders it for users who may read reports, which is where the figures come from.
 */
export default function RevenueSection({ stats, revenue, onOpenFees }) {
  const { t, i18n } = useTranslation();

  return (
    <Grid container spacing={2}>
      <Grid item xs={12} md={4}>
        <StatCard
          icon={<PaidIcon />}
          color="success"
          label={t('fees.summaryCollected')}
          value={formatCurrency(stats.collected ?? 0, i18n.language)}
          hint={t('fees.collectionRate', { rate: stats.collectionRate ?? 0 })}
          onClick={onOpenFees}
        />
      </Grid>
      <Grid item xs={12} md={8}>
        <RevenueTrendChart data={revenue} />
      </Grid>
    </Grid>
  );
}
