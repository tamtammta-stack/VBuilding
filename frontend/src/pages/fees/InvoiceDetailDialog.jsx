import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useTranslation } from 'react-i18next';
import { formatCurrency, formatDate } from '../../utils/format';
import { canCancelInvoice, canRecordPayment, formatPeriod } from './invoiceRules';

const NO_INVOICE = { items: [], payments: [] };

/**
 * Read-only view of one invoice with its lines and its payments.
 *
 * `onRecordPayment` and `onCancel` are omitted when the user lacks the permission, so the buttons
 * appear only when both the permission and the invoice's own state allow the action.
 */
export default function InvoiceDetailDialog({ invoice, open, onClose, onRecordPayment, onCancel }) {
  const { t, i18n } = useTranslation();
  const money = (value) => formatCurrency(value, i18n.language);

  // The dialog stays mounted while it animates closed, so there may be no invoice to show.
  const shown = invoice ?? NO_INVOICE;
  const lines = shown.items;
  const payments = shown.payments;
  const isPayable = Boolean(onRecordPayment) && canRecordPayment(invoice);
  const isCancellable = Boolean(onCancel) && canCancelInvoice(invoice);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>{t('fees.invoiceDetail', { code: shown.code })}</DialogTitle>

      <DialogContent dividers>
        <Stack direction="row" spacing={3} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
          <Fact label={t('fees.apartment')} value={shown.apartmentCode} />
          <Fact
            label={t('fees.period')}
            value={formatPeriod(shown.periodMonth, shown.periodYear)}
          />
          <Fact label={t('fees.dueDate')} value={formatDate(shown.dueDate, i18n.language)} />
          <Fact label={t('fees.outstanding')} value={money(shown.outstanding)} strong />
        </Stack>

        <Typography variant="subtitle2" gutterBottom>
          {t('fees.items')}
        </Typography>
        <Table size="small" sx={{ mb: 3 }}>
          <TableHead>
            <TableRow>
              <TableCell>{t('fees.feeName')}</TableCell>
              <TableCell align="right">{t('fees.quantity')}</TableCell>
              <TableCell align="right">{t('fees.unitPrice')}</TableCell>
              <TableCell align="right">{t('fees.amount')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {lines.map((line) => (
              <TableRow key={line.id}>
                <TableCell>{line.description}</TableCell>
                <TableCell align="right">{line.quantity}</TableCell>
                <TableCell align="right">{money(line.unitPrice)}</TableCell>
                <TableCell align="right">{money(line.amount)}</TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={3} align="right">
                <strong>{t('common.total')}</strong>
              </TableCell>
              <TableCell align="right">
                <strong>{money(shown.totalAmount)}</strong>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>

        <Typography variant="subtitle2" gutterBottom>
          {t('fees.payments')}
        </Typography>
        {payments.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            {t('fees.noPayments')}
          </Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{t('fees.paymentDate')}</TableCell>
                <TableCell>{t('fees.paymentMethod')}</TableCell>
                <TableCell>{t('fees.paymentReference')}</TableCell>
                <TableCell align="right">{t('fees.paymentAmount')}</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>{formatDate(payment.paidAt, i18n.language)}</TableCell>
                  <TableCell>{t(`enums.paymentMethod.${payment.method}`)}</TableCell>
                  <TableCell>{payment.reference ?? t('common.notAvailable')}</TableCell>
                  <TableCell align="right">{money(payment.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>

      <DialogActions>
        {isCancellable && (
          <Button color="error" onClick={() => onCancel(invoice)}>
            {t('fees.cancelInvoice')}
          </Button>
        )}
        <Box sx={{ flexGrow: 1 }} />
        <Button onClick={onClose}>{t('common.close')}</Button>
        {isPayable && (
          <Button variant="contained" onClick={() => onRecordPayment(invoice)}>
            {t('fees.recordPayment')}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

/** One caption-over-value pair in the header strip of the dialog. */
function Fact({ label, value, strong = false }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" display="block">
        {label}
      </Typography>
      <Typography fontWeight={strong ? 700 : undefined}>{value}</Typography>
    </Box>
  );
}
