import { Checkbox, FormControlLabel, MenuItem, Stack, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { GenderValues, ResidentTypeValues, enumOptions } from '../../api/enums';
import FormDialog from '../../components/FormDialog';
import { EMPTY_RESIDENT, residentDraftOf } from './residentRules';

/** Creates a resident profile, or edits the one passed as `resident`. */
export default function ResidentFormDialog({ open, resident, apartments, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(EMPTY_RESIDENT);

  const defaultApartmentId = apartments[0]?.id;

  // The dialog stays mounted so it can animate closed, so the draft is refilled every time it
  // opens instead of by remounting the component.
  useEffect(() => {
    if (open) setDraft(residentDraftOf(resident, defaultApartmentId));
  }, [open, resident, defaultApartmentId]);

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));
  const genderOptions = enumOptions(t, 'gender', GenderValues);
  const typeOptions = enumOptions(t, 'residentType', ResidentTypeValues);

  return (
    <FormDialog
      open={open}
      title={resident ? t('residents.edit') : t('residents.add')}
      onClose={onClose}
      onSubmit={() => onSubmit(draft)}
    >
      <TextField
        select
        label={t('residents.apartment')}
        value={draft.apartmentId ?? ''}
        onChange={(event) => update('apartmentId', event.target.value)}
        required
      >
        {apartments.map((apartment) => (
          <MenuItem key={apartment.id} value={apartment.id}>
            {apartment.code} — {apartment.floorName}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        label={t('residents.fullName')}
        value={draft.fullName ?? ''}
        onChange={(event) => update('fullName', event.target.value)}
        required
      />

      <Stack direction="row" spacing={2}>
        <TextField
          fullWidth
          label={t('residents.phone')}
          value={draft.phone ?? ''}
          onChange={(event) => update('phone', event.target.value)}
        />
        <TextField
          fullWidth
          label={t('residents.email')}
          value={draft.email ?? ''}
          onChange={(event) => update('email', event.target.value)}
        />
      </Stack>

      <Stack direction="row" spacing={2}>
        <TextField
          fullWidth
          label={t('residents.identityNumber')}
          value={draft.identityNumber ?? ''}
          onChange={(event) => update('identityNumber', event.target.value)}
        />
        <TextField
          fullWidth
          label={t('residents.dateOfBirth')}
          type="date"
          InputLabelProps={{ shrink: true }}
          value={draft.dateOfBirth ?? ''}
          onChange={(event) => update('dateOfBirth', event.target.value)}
        />
      </Stack>

      <Stack direction="row" spacing={2}>
        <TextField
          select
          fullWidth
          label={t('residents.gender')}
          value={draft.gender ?? EMPTY_RESIDENT.gender}
          onChange={(event) => update('gender', Number(event.target.value))}
        >
          {genderOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          fullWidth
          label={t('residents.type')}
          value={draft.type ?? EMPTY_RESIDENT.type}
          onChange={(event) => update('type', Number(event.target.value))}
        >
          {typeOptions.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      </Stack>

      <Stack direction="row" spacing={2}>
        <TextField
          fullWidth
          label={t('residents.relationship')}
          value={draft.relationshipToOwner ?? ''}
          onChange={(event) => update('relationshipToOwner', event.target.value)}
        />
        <TextField
          fullWidth
          label={t('residents.movedIn')}
          type="date"
          InputLabelProps={{ shrink: true }}
          value={draft.movedInAt ?? ''}
          onChange={(event) => update('movedInAt', event.target.value)}
        />
      </Stack>

      <TextField
        label={t('residents.note')}
        multiline
        rows={2}
        value={draft.note ?? ''}
        onChange={(event) => update('note', event.target.value)}
      />

      <Stack direction="row" spacing={2}>
        <FormControlLabel
          label={t('residents.primaryContact')}
          control={
            <Checkbox
              checked={draft.isPrimaryContact ?? false}
              onChange={(event) => update('isPrimaryContact', event.target.checked)}
            />
          }
        />
        <FormControlLabel
          label={t('residents.living')}
          control={
            <Checkbox
              checked={draft.isActive ?? true}
              onChange={(event) => update('isActive', event.target.checked)}
            />
          }
        />
      </Stack>
    </FormDialog>
  );
}
