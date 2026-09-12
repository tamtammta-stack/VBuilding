import PaidIcon from '@mui/icons-material/Paid';
import PercentIcon from '@mui/icons-material/Percent';
import SavingsIcon from '@mui/icons-material/Savings';
import { Grid } from '@mui/material';
import { useTranslation } from 'react-i18next';
import StatCard from '../../components/StatCard';
import { formatCurrency } from '../../utils/format';

/** The four headline figures of the selected year; `overview` is null until the API answers. */
export default function ReportSummaryCards({ overview }) {
  const { t, i18n } = useTranslation();
  const amount = (value) => formatCurrency(value ?? 0, i18n.language);

  const tiles = [
    {
      key: 'total',
      icon: <PaidIcon />,
      color: 'primary',
      label: t('reports.totalRevenue'),
      value: amount(overview?.totalRevenue),
    },
    {
      key: 'collected',
      icon: <SavingsIcon />,
      color: 'success',
      label: t('reports.collected'),
      value: amount(overview?.collectedRevenue),
    },
    {
      key: 'outstanding',
      icon: <SavingsIcon />,
      color: 'warning',
      label: t('reports.outstanding'),
      value: amount(overview?.outstandingRevenue),
    },
    {
      key: 'rate',
      icon: <PercentIcon />,
      color: 'secondary',
      label: t('reports.collectionRate'),
      value: `${overview?.collectionRate ?? 0}%`,
    },
  ];

  return (
    <Grid container spacing={2}>
      {tiles.map(({ key, ...tile }) => (
        <Grid item xs={12} sm={6} lg={3} key={key}>
          <StatCard {...tile} />
        </Grid>
      ))}
    </Grid>
  );
}
