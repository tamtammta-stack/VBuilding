import PaidIcon from '@mui/icons-material/Paid';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import SavingsIcon from '@mui/icons-material/Savings';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { Grid } from '@mui/material';
import { useTranslation } from 'react-i18next';
import StatCard from '../../components/StatCard';
import { formatCurrency } from '../../utils/format';

/** The four tiles above the invoice table; `summary` is null until the first response arrives. */
export default function InvoiceSummaryCards({ summary }) {
  const { t, i18n } = useTranslation();
  const amount = (value) => formatCurrency(value, i18n.language);

  const tiles = [
    {
      key: 'billed',
      icon: <ReceiptLongIcon />,
      color: 'primary',
      label: t('fees.summaryTotal'),
      value: amount(summary?.totalAmount),
      hint: `${summary?.invoiceCount ?? 0} ${t('fees.tabInvoices').toLowerCase()}`,
    },
    {
      key: 'collected',
      icon: <PaidIcon />,
      color: 'success',
      label: t('fees.summaryCollected'),
      value: amount(summary?.collectedAmount),
      hint: t('fees.collectionRate', { rate: summary?.collectionRate ?? 0 }),
    },
    {
      key: 'outstanding',
      icon: <SavingsIcon />,
      color: 'warning',
      label: t('fees.summaryOutstanding'),
      value: amount(summary?.outstandingAmount),
    },
    {
      key: 'overdue',
      icon: <WarningAmberIcon />,
      color: 'error',
      label: t('fees.summaryOverdue'),
      value: summary?.overdueCount ?? 0,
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
