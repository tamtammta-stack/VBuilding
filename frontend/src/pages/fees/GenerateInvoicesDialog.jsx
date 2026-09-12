import {
  Box,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FormDialog from '../../components/FormDialog';
import { CURRENT_MONTH, CURRENT_YEAR, MONTHS, monthLabel, recentYears } from './invoiceRules';

/** Only the period just closed and the one before it are worth billing again. */
const YEAR_CHOICES = recentYears(2);

const EMPTY_DRAFT = {
  year: CURRENT_YEAR,
  month: CURRENT_MONTH,
  issueDate: '',
  dueDate: '',
  feeTypeIds: [],
};

/** Bills every apartment of the selected building for one period. */
export default function GenerateInvoicesDialog({ open, feeTypes, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(EMPTY_DRAFT);

  // The dialog stays mounted so it can animate closed, so the draft is refilled every time it
  // opens instead of by remounting the component.
  useEffect(() => {
    if (open) setDraft(EMPTY_DRAFT);
  }, [open]);

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));

  const toggleFeeType = (id) =>
    setDraft((previous) => ({
      ...previous,
      feeTypeIds: previous.feeTypeIds.includes(id)
        ? previous.feeTypeIds.filter((selected) => selected !== id)
        : [...previous.feeTypeIds, id],
    }));

  const activeFeeTypes = feeTypes.filter((feeType) => feeType.isActive);

  return (
    <FormDialog
      open={open}
      title={t('fees.generateTitle')}
      submitLabel={t('fees.generate')}
      onClose={onClose}
      onSubmit={() => onSubmit(draft)}
    >
      <Typography variant="body2" color="text.secondary">
        {t('fees.generateHint')}
      </Typography>

      <Stack direction="row" spacing={2}>
        <TextField
          select
          fullWidth
          label={t('fees.year')}
          value={draft.year}
          onChange={(event) => update('year', event.target.value)}
        >
          {YEAR_CHOICES.map((year) => (
            <MenuItem key={year} value={year}>
              {year}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          fullWidth
          label={t('fees.month')}
          value={draft.month}
          onChange={(event) => update('month', event.target.value)}
        >
          {MONTHS.map((month) => (
            <MenuItem key={month} value={month}>
              {monthLabel(month)}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <Stack direction="row" spacing={2}>
        <TextField
          fullWidth
          label={t('fees.issueDate')}
          type="date"
          InputLabelProps={{ shrink: true }}
          value={draft.issueDate}
          onChange={(event) => update('issueDate', event.target.value)}
        />
        <TextField
          fullWidth
          label={t('fees.dueDate')}
          type="date"
          InputLabelProps={{ shrink: true }}
          value={draft.dueDate}
          onChange={(event) => update('dueDate', event.target.value)}
        />
      </Stack>

      <Box>
        <Typography variant="subtitle2">{t('fees.feeTypes')}</Typography>
        <Typography variant="caption" color="text.secondary">
          {t('fees.feeTypesHint')}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', mt: 1 }}>
          {activeFeeTypes.map((feeType) => (
            <FormControlLabel
              key={feeType.id}
              sx={{ width: 220 }}
              control={
                <Checkbox
                  size="small"
                  checked={draft.feeTypeIds.includes(feeType.id)}
                  onChange={() => toggleFeeType(feeType.id)}
                />
              }
              label={<Typography variant="body2">{feeType.name}</Typography>}
            />
          ))}
        </Box>
      </Box>
    </FormDialog>
  );
}
