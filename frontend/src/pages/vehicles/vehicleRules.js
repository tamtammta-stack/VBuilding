import { toDateInput } from '../../utils/format';

/**
 * The pure rules of the vehicle screen: the shape of the registration form and the payload it
 * posts. Kept out of the components so the dialog, the hook and the table cannot drift apart.
 *
 * The numbers mirror `VehicleType` in VBuilding.Domain.
 */

const MOTORBIKE_TYPE = 0;

/** Motorbikes outnumber everything else in the basement, so the form opens on one. */
export const EMPTY_VEHICLE = {
  apartmentId: '',
  residentId: '',
  ownerName: '',
  plateNumber: '',
  type: MOTORBIKE_TYPE,
  brand: '',
  color: '',
  cardNumber: '',
  registeredAt: '',
  expiredAt: '',
  isActive: true,
  note: '',
};

/**
 * `vehicle` is null when the dialog was opened to register one; it then lands on the first
 * apartment. An owner is optional, so a missing one has to read as "not assigned" rather than
 * leave the select uncontrolled.
 */
export function vehicleDraftOf(vehicle, defaultApartmentId) {
  if (!vehicle) return { ...EMPTY_VEHICLE, apartmentId: defaultApartmentId ?? '' };

  return {
    ...EMPTY_VEHICLE,
    ...vehicle,
    residentId: vehicle.residentId ?? '',
    ownerName: vehicle.ownerName ?? '',
    registeredAt: toDateInput(vehicle.registeredAt),
    expiredAt: toDateInput(vehicle.expiredAt),
  };
}

/**
 * The API takes a nullable owner and `DateTime?` dates, so an empty box has to become null rather
 * than an empty string. The `yyyy-MM-dd` the date boxes produce is posted as it stands: turning it
 * into an instant would move the day across midnight in UTC+7.
 *
 * A typed owner name only goes with "no resident": the server drops it otherwise, and the form
 * hides the box, so the payload agrees with what the user saw.
 */
export function vehiclePayloadOf(draft) {
  return {
    ...draft,
    residentId: draft.residentId || null,
    ownerName: draft.residentId ? null : draft.ownerName?.trim() || null,
    registeredAt: draft.registeredAt || null,
    expiredAt: draft.expiredAt || null,
  };
}
