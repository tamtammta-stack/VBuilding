import PaidIcon from '@mui/icons-material/Paid';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { IconButton, Paper, Tooltip } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { InvoiceStatusColor } from '../../api/enums';
import DataTable from '../../components/DataTable';
import StatusChip from '../../components/StatusChip';
import { formatCurrency, formatDate } from '../../utils/format';
import { canRecordPayment, formatPeriod } from './invoiceRules';

/**
 * The invoice list. `onRecordPayment` is left out when the user may not collect money, so the
 * permission gate lives in the page and this component only asks whether it has a handler.
 */
export default function InvoiceTable({
  invoices,
  loading,
  pagination,
  onOpenDetail,
  onRecordPayment,
}) {
  const { t, i18n } = useTranslation();
  const money = (value) => formatCurrency(value, i18n.language);

  const renderActions = (invoice) => (
    <>
      <Tooltip title={t('common.details')}>
        <IconButton size="small" onClick={() => onOpenDetail(invoice)}>
          <VisibilityIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      {onRecordPayment && canRecordPayment(invoice) && (
        <Tooltip title={t('fees.recordPayment')}>
          <IconButton size="small" color="success" onClick={() => onRecordPayment(invoice)}>
            <PaidIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </>
  );

  const columns = [
    {
      key: 'code',
      label: t('fees.invoiceCode'),
      render: (invoice) => <strong>{invoice.code}</strong>,
    },
    {
      key: 'period',
      label: t('fees.period'),
      render: (invoice) => formatPeriod(invoice.periodMonth, invoice.periodYear),
    },
    { key: 'apartmentCode', label: t('fees.apartment') },
    {
      key: 'payer',
      label: t('fees.payer'),
      render: (invoice) => invoice.residentName ?? t('common.notAvailable'),
    },
    {
      key: 'totalAmount',
      label: t('fees.total'),
      align: 'right',
      render: (invoice) => money(invoice.totalAmount),
    },
    {
      key: 'outstanding',
      label: t('fees.outstanding'),
      align: 'right',
      render: (invoice) => money(invoice.outstanding),
    },
    {
      key: 'dueDate',
      label: t('fees.dueDate'),
      render: (invoice) => formatDate(invoice.dueDate, i18n.language),
    },
    {
      key: 'status',
      label: t('common.status'),
      render: (invoice) => (
        <StatusChip
          label={t(`enums.invoiceStatus.${invoice.status}`)}
          color={InvoiceStatusColor[invoice.status]}
        />
      ),
    },
    { key: 'actions', label: t('common.actions'), align: 'right', render: renderActions },
  ];

  return (
    <Paper>
      <DataTable
        columns={columns}
        rows={invoices}
        loading={loading}
        pagination={pagination}
        size="small"
      />
    </Paper>
  );
}
