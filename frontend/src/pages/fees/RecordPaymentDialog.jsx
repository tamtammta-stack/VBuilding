import { MenuItem, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PaymentMethodValues, enumOptions } from '../../api/enums';
import FormDialog from '../../components/FormDialog';
import { formatCurrency } from '../../utils/format';
import { DEFAULT_PAYMENT_METHOD } from './invoiceRules';

const EMPTY_PAYMENT = { amount: 0, paidAt: '', method: DEFAULT_PAYMENT_METHOD, reference: '' };

/** Records money received against `invoice`, pre-filled with everything that is still owed. */
export default function RecordPaymentDialog({ open, invoice, onClose, onSubmit }) {
  const { t, i18n } = useTranslation();
  const [draft, setDraft] = useState(EMPTY_PAYMENT);

  // The dialog stays mounted so it can animate closed, so the draft is refilled every time it
  // opens instead of by remounting the component.
  useEffect(() => {
    if (open) setDraft({ ...EMPTY_PAYMENT, amount: invoice?.outstanding ?? 0 });
  }, [open, invoice]);

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));
  const methodOptions = enumOptions(t, 'paymentMethod', PaymentMethodValues);

  return (
    <FormDialog
      open={open}
      title={t('fees.recordPayment')}
      maxWidth="xs"
      onClose={onClose}
      onSubmit={() => onSubmit(draft)}
    >
      <TextField
        label={t('fees.paymentAmount')}
        type="number"
        value={draft.amount}
        onChange={(event) => update('amount', event.target.value)}
        helperText={formatCurrency(draft.amount, i18n.language)}
      />
      <TextField
        label={t('fees.paymentDate')}
        type="date"
        InputLabelProps={{ shrink: true }}
        value={draft.paidAt}
        onChange={(event) => update('paidAt', event.target.value)}
      />
      <TextField
        select
        label={t('fees.paymentMethod')}
        value={draft.method}
        onChange={(event) => update('method', Number(event.target.value))}
      >
        {methodOptions.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        label={t('fees.paymentReference')}
        value={draft.reference}
        onChange={(event) => update('reference', event.target.value)}
      />
    </FormDialog>
  );
}
