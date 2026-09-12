import { MenuItem, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FormDialog from '../../components/FormDialog';
import { assignDraftOf } from './planRules';

/**
 * Puts one tenant on a plan. `target` carries the tenant and the subscription it already has, so
 * reopening the dialog shows what is in force rather than an empty form.
 */
export default function AssignPlanDialog({ open, target, plans, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(() => assignDraftOf(null));

  // The dialog stays mounted so it can animate closed, so the draft is refilled every time it
  // opens instead of by remounting the component.
  useEffect(() => {
    if (open) setDraft(assignDraftOf(target?.subscription));
  }, [open, target]);

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));

  return (
    <FormDialog
      open={open}
      title={t('plans.assignTitle', { name: target?.tenant?.name ?? '' })}
      maxWidth="xs"
      onClose={onClose}
      onSubmit={() => onSubmit(draft)}
      submitDisabled={!draft.planId}
    >
      <TextField
        required
        select
        label={t('plans.plan')}
        value={draft.planId}
        onChange={(event) => update('planId', event.target.value)}
      >
        {plans.map((plan) => (
          <MenuItem key={plan.id} value={plan.id}>
            {plan.name}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        type="date"
        label={t('plans.expiresAt')}
        value={draft.expiresAt}
        onChange={(event) => update('expiresAt', event.target.value)}
        InputLabelProps={{ shrink: true }}
        helperText={t('plans.expiresAtHint')}
      />

      <TextField
        label={t('plans.note')}
        multiline
        minRows={2}
        value={draft.note}
        onChange={(event) => update('note', event.target.value)}
      />
    </FormDialog>
  );
}
