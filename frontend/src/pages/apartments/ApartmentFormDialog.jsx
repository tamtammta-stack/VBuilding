import { MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FormDialog from '../../components/FormDialog';
import { CARD_KINDS, EMPTY_APARTMENT, apartmentDraftOf } from './apartmentRules';
import { apartmentStatusMenuItems } from './ApartmentStatusMenuItems';

/** Creates an apartment, or edits the one passed as `apartment`. */
export default function ApartmentFormDialog({ open, apartment, floors, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(EMPTY_APARTMENT);

  const defaultFloorId = floors[0]?.id;

  // The dialog stays mounted so it can animate closed, so the draft is refilled every time it
  // opens instead of by remounting the component.
  useEffect(() => {
    if (open) setDraft(apartmentDraftOf(apartment, defaultFloorId));
  }, [open, apartment, defaultFloorId]);

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));
  const updateCards = (kind, value) =>
    setDraft((previous) => ({ ...previous, cards: { ...previous.cards, [kind]: value } }));

  return (
    <FormDialog
      open={open}
      title={apartment ? t('apartments.edit') : t('apartments.add')}
      maxWidth="xs"
      onClose={onClose}
      onSubmit={() => onSubmit(draft)}
    >
      <TextField
        select
        label={t('apartments.floor')}
        value={draft.floorId ?? ''}
        onChange={(event) => update('floorId', event.target.value)}
      >
        {floors.map((floor) => (
          <MenuItem key={floor.id} value={floor.id}>
            {floor.name}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        label={t('apartments.code')}
        value={draft.code ?? ''}
        onChange={(event) => update('code', event.target.value)}
        required
      />

      {/* The unit is part of the label rather than the value, which stays a plain number. */}
      <TextField
        label={`${t('apartments.area')} (m²)`}
        type="number"
        value={draft.area ?? 0}
        onChange={(event) => update('area', event.target.value)}
      />

      <TextField
        label={t('apartments.bedroomsFull')}
        type="number"
        value={draft.bedroomCount ?? 0}
        onChange={(event) => update('bedroomCount', event.target.value)}
      />

      <TextField
        select
        label={t('common.status')}
        value={draft.status ?? EMPTY_APARTMENT.status}
        onChange={(event) => update('status', Number(event.target.value))}
      >
        {apartmentStatusMenuItems(t)}
      </TextField>

      <Typography variant="subtitle2" fontWeight={700}>
        {t('apartments.cards')}
      </Typography>
      <Stack direction="row" spacing={1}>
        {CARD_KINDS.map((kind) => (
          <TextField
            key={kind}
            fullWidth
            size="small"
            type="number"
            label={t(`apartments.${kind}CardsShort`)}
            value={draft.cards?.[kind] ?? 0}
            onChange={(event) => updateCards(kind, event.target.value)}
            inputProps={{ min: 0 }}
          />
        ))}
      </Stack>
    </FormDialog>
  );
}
