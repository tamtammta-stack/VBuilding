import { Checkbox, FormControlLabel, Stack, TextField } from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FormDialog from '../../components/FormDialog';
import PlanFeatureEditor from './PlanFeatureEditor';
import { emptyPlanDraft, featureRowsOf, planDraftOf } from './planRules';

/** Creates a plan, or edits the one passed as `plan`. */
export default function PlanDialog({ open, plan, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(emptyPlanDraft);

  // The dialog stays mounted so it can animate closed, so the draft is refilled every time it
  // opens instead of by remounting the component.
  useEffect(() => {
    if (open) setDraft(planDraftOf(plan));
  }, [open, plan]);

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));

  const updateFeature = useCallback(
    (name, value) =>
      setDraft((previous) => ({
        ...previous,
        features: { ...previous.features, [name]: value },
      })),
    [],
  );

  const flags = [
    // Exactly one plan is the default; the server moves the flag off whichever plan held it.
    { field: 'isDefault', label: t('plans.isDefault') },
    { field: 'isActive', label: t('common.active') },
  ];

  return (
    <FormDialog
      open={open}
      title={plan ? t('plans.edit') : t('plans.add')}
      onClose={onClose}
      onSubmit={() => onSubmit(draft)}
      submitDisabled={!draft.code.trim() || !draft.name.trim()}
    >
      <TextField
        required
        label={t('plans.code')}
        value={draft.code}
        onChange={(event) => update('code', event.target.value)}
        // Subscriptions and the feature checks on the server both quote the code, so it is fixed.
        disabled={Boolean(plan)}
        helperText={plan ? t('plans.codeReadOnly') : t('plans.codeHint')}
      />

      <TextField
        required
        label={t('plans.name')}
        value={draft.name}
        onChange={(event) => update('name', event.target.value)}
      />

      <TextField
        label={t('plans.description')}
        multiline
        minRows={2}
        value={draft.description}
        onChange={(event) => update('description', event.target.value)}
      />

      <Stack direction="row" spacing={2}>
        <TextField
          fullWidth
          type="number"
          label={t('plans.monthlyPrice')}
          value={draft.monthlyPrice}
          onChange={(event) => update('monthlyPrice', event.target.value)}
          inputProps={{ min: 0 }}
        />
        <TextField
          fullWidth
          type="number"
          label={t('plans.displayOrder')}
          value={draft.displayOrder}
          onChange={(event) => update('displayOrder', event.target.value)}
        />
      </Stack>

      <Stack direction="row" spacing={2}>
        {flags.map((flag) => (
          <FormControlLabel
            key={flag.field}
            label={flag.label}
            control={
              <Checkbox
                checked={Boolean(draft[flag.field])}
                onChange={(event) => update(flag.field, event.target.checked)}
              />
            }
          />
        ))}
      </Stack>

      <PlanFeatureEditor rows={featureRowsOf(draft)} onChange={updateFeature} />
    </FormDialog>
  );
}
