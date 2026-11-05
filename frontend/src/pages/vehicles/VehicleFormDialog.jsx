import { Checkbox, FormControlLabel, MenuItem, Stack, TextField } from '@mui/material';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { residentsApi } from '../../api';
import { VehicleTypeValues, enumOptions } from '../../api/enums';
import FormDialog from '../../components/FormDialog';
import { useLookup } from '../../hooks';
import { EMPTY_VEHICLE, vehicleDraftOf } from './vehicleRules';

/** Registers a vehicle, or edits the one passed as `vehicle`. */
export default function VehicleFormDialog({ open, vehicle, apartments, onClose, onSubmit }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(EMPTY_VEHICLE);

  const defaultApartmentId = apartments[0]?.id;

  // The dialog stays mounted so it can animate closed, so the draft is refilled every time it
  // opens instead of by remounting the component.
  useEffect(() => {
    if (open) setDraft(vehicleDraftOf(vehicle, defaultApartmentId));
  }, [open, vehicle, defaultApartmentId]);

  // Owner candidates are limited to the residents of the apartment chosen above. That apartment is
  // draft state, so the lookup has to live here rather than in the page.
  const { options: residents } = useLookup(
    () => residentsApi.ofApartment(draft.apartmentId),
    [draft.apartmentId],
    Boolean(draft.apartmentId),
  );

  const update = (field, value) => setDraft((previous) => ({ ...previous, [field]: value }));
  const typeOptions = enumOptions(t, 'vehicleType', VehicleTypeValues);

  // While the residents of a newly chosen apartment load, the previous owner is not one of them.
  const ownerId = residents.some((resident) => resident.id === draft.residentId)
    ? draft.residentId
    : '';

  return (
    <FormDialog
      open={open}
      title={vehicle ? t('vehicles.edit') : t('vehicles.add')}
      onClose={onClose}
      onSubmit={() => onSubmit(draft)}
    >
      {/* Moving a vehicle to another apartment invalidates its owner along with it. */}
      <TextField
        select
        label={t('vehicles.apartment')}
        value={draft.apartmentId ?? ''}
        onChange={(event) =>
          setDraft({ ...draft, apartmentId: event.target.value, residentId: '' })
        }
        required
      >
        {apartments.map((apartment) => (
          <MenuItem key={apartment.id} value={apartment.id}>
            {apartment.code} — {apartment.floorName}
          </MenuItem>
        ))}
      </TextField>

      <TextField
        select
        label={t('vehicles.owner')}
        helperText={t('vehicles.ownerHint')}
        value={ownerId}
        onChange={(event) => update('residentId', event.target.value)}
      >
        <MenuItem value="">{t('vehicles.noOwner')}</MenuItem>
        {residents.map((resident) => (
          <MenuItem key={resident.id} value={resident.id}>
            {resident.fullName}
          </MenuItem>
        ))}
      </TextField>

      {/* Somebody who is not on file, such as a relative; a chosen resident replaces it. */}
      {!ownerId && (
        <TextField
          label={t('vehicles.ownerName')}
          helperText={t('vehicles.ownerNameHint')}
          value={draft.ownerName ?? ''}
          onChange={(event) => update('ownerName', event.target.value)}
        />
      )}

      <Stack direction="row" spacing={2}>
        <TextField
          fullWidth
          label={t('vehicles.plateNumber')}
          value={draft.plateNumber ?? ''}
          onChange={(event) => update('plateNumber', event.target.value)}
          required
        />
        <TextField
          select
          fullWidth
          label={t('vehicles.type')}
          value={draft.type ?? EMPTY_VEHICLE.type}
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
          label={t('vehicles.brand')}
          value={draft.brand ?? ''}
          onChange={(event) => update('brand', event.target.value)}
        />
        <TextField
          fullWidth
          label={t('vehicles.color')}
          value={draft.color ?? ''}
          onChange={(event) => update('color', event.target.value)}
        />
      </Stack>

      <Stack direction="row" spacing={2}>
        <TextField
          fullWidth
          label={t('vehicles.cardNumber')}
          value={draft.cardNumber ?? ''}
          onChange={(event) => update('cardNumber', event.target.value)}
        />
        <TextField
          fullWidth
          label={t('vehicles.expiry')}
          type="date"
          InputLabelProps={{ shrink: true }}
          value={draft.expiredAt ?? ''}
          onChange={(event) => update('expiredAt', event.target.value)}
        />
      </Stack>

      <TextField
        label={t('vehicles.note')}
        multiline
        rows={2}
        value={draft.note ?? ''}
        onChange={(event) => update('note', event.target.value)}
      />

      <FormControlLabel
        label={t('vehicles.inUseLabel')}
        control={
          <Checkbox
            checked={draft.isActive ?? true}
            onChange={(event) => update('isActive', event.target.checked)}
          />
        }
      />
    </FormDialog>
  );
}
