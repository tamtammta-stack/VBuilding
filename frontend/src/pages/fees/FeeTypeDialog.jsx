import { Checkbox, FormControlLabel, MenuItem, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FeeCalculationValues, enumOptions } from '../../api/enums';
import FormDialog from '../../components/FormDialog';
import { formatCurrency } from '../../utils/format';

const EMPTY_FEE_TYPE = {
  code: '',
  name: '',
  calculation: 0,
  unitPrice: 0,
  unit: '',
  isActive: true,
  note: '',
};

/** Creates a fee type, or edits the one passed as `feeType`. */
export default function FeeTypeDialog({ open, feeType, onClose, onSubmit }) {
  const { t, i18n } = useTranslation();
  const [draft, setDraft] = useState(EMPTY_FEE_TYPE);

  // The dialog stays mounted so it can animate closed, so the draft is refilled every time it
  // opens instead of by remounting the component.
  useEffect(() => {
    if (open) setDraft(feeType ? { ...feeType } : { ...EMPTY_FEE_TYPE });
  }, [open, feeType]);

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));
  const calculationOptions = enumOptions(t, 'feeCalculation', FeeCalculationValues);

  return (
    <FormDialog
      open={open}
      title={feeType ? t('fees.editFeeType') : t('fees.addFeeType')}
      maxWidth="xs"
      onClose={onClose}
      onSubmit={() => onSubmit(draft)}
    >
      <TextField
        label={t('fees.feeCode')}
        value={draft.code ?? ''}
        onChange={(event) => update('code', event.target.value)}
        required
      />
      <TextField
        label={t('fees.feeName')}
        value={draft.name ?? ''}
        onChange={(event) => update('name', event.target.value)}
        required
      />
      <TextField
        select
        label={t('fees.calculation')}
        value={draft.calculation ?? 0}
        onChange={(event) => update('calculation', Number(event.target.value))}
      >
        {calculationOptions.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        label={t('fees.unitPriceLabel')}
        type="number"
        value={draft.unitPrice ?? 0}
        onChange={(event) => update('unitPrice', event.target.value)}
        helperText={formatCurrency(draft.unitPrice, i18n.language)}
      />
      <TextField
        label={t('fees.unit')}
        value={draft.unit ?? ''}
        onChange={(event) => update('unit', event.target.value)}
      />
      <FormControlLabel
        control={
          <Checkbox
            checked={draft.isActive ?? true}
            onChange={(event) => update('isActive', event.target.checked)}
          />
        }
        label={t('common.active')}
      />
    </FormDialog>
  );
}
