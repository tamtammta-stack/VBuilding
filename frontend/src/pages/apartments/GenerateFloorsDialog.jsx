import { TextField } from '@mui/material';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import FormDialog from '../../components/FormDialog';
import { DEFAULT_GENERATION } from './apartmentRules';

/**
 * Creates a whole range of floors and their apartments in one call.
 *
 * The draft deliberately survives closing: laying out a building usually takes several passes with
 * a different prefix or floor range each time, and retyping the previous one is pure friction.
 */
export default function GenerateFloorsDialog({ open, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(DEFAULT_GENERATION);

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));

  return (
    <FormDialog
      open={open}
      title={t('apartments.generateTitle')}
      submitLabel={t('common.create')}
      maxWidth="xs"
      onClose={onClose}
      onSubmit={() => onSubmit(draft)}
    >
      <TextField
        label={t('apartments.fromLevel')}
        type="number"
        value={draft.fromLevel}
        onChange={(event) => update('fromLevel', event.target.value)}
      />

      <TextField
        label={t('apartments.toLevel')}
        type="number"
        value={draft.toLevel}
        onChange={(event) => update('toLevel', event.target.value)}
      />

      <TextField
        label={t('apartments.perFloor')}
        type="number"
        helperText={t('apartments.perFloorHint')}
        value={draft.apartmentsPerFloor}
        onChange={(event) => update('apartmentsPerFloor', event.target.value)}
      />

      <TextField
        label={t('apartments.codePrefix')}
        helperText={t('apartments.codePrefixHint')}
        value={draft.codePrefix}
        onChange={(event) => update('codePrefix', event.target.value)}
      />
    </FormDialog>
  );
}
