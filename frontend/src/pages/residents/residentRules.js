import { toDateInput } from '../../utils/format';

/**
 * The pure rules of the resident screen: the shape of the profile form, the payload it posts and
 * the one condition the account button depends on. Kept out of the components so the dialogs, the
 * hook and the table cannot drift apart.
 *
 * The numbers mirror `ResidentType` and `Gender` in VBuilding.Domain.
 */

const OWNER_TYPE = 0;
const UNKNOWN_GENDER = 0;

/** Most profiles are added for the owner of a newly sold apartment, hence the defaults. */
export const EMPTY_RESIDENT = {
  apartmentId: '',
  fullName: '',
  phone: '',
  email: '',
  identityNumber: '',
  dateOfBirth: '',
  gender: UNKNOWN_GENDER,
  type: OWNER_TYPE,
  relationshipToOwner: '',
  isPrimaryContact: false,
  movedInAt: '',
  movedOutAt: '',
  note: '',
  isActive: true,
};

/**
 * `resident` is null when the dialog was opened to add one; it then lands on the first apartment.
 *
 * Editing keeps the fields the API returns but the form does not show — `movedOutAt` above all,
 * which would otherwise be wiped every time somebody corrects a phone number.
 */
export function residentDraftOf(resident, defaultApartmentId) {
  if (!resident) return { ...EMPTY_RESIDENT, apartmentId: defaultApartmentId ?? '' };

  return {
    ...EMPTY_RESIDENT,
    ...resident,
    dateOfBirth: toDateInput(resident.dateOfBirth),
    movedInAt: toDateInput(resident.movedInAt),
    movedOutAt: toDateInput(resident.movedOutAt),
  };
}

/**
 * The API takes `DateTime?` and a nullable email, so an empty box has to become null rather than
 * an empty string. The `yyyy-MM-dd` the date boxes produce is posted as it stands: turning it into
 * an instant would move the day across midnight in UTC+7.
 */
export function residentPayloadOf(draft) {
  return {
    ...draft,
    email: draft.email || null,
    dateOfBirth: draft.dateOfBirth || null,
    movedInAt: draft.movedInAt || null,
    movedOutAt: draft.movedOutAt || null,
  };
}

/** A resident gets a single portal account, so the button disappears once one exists. */
export function canCreateAccount(resident) {
  return !resident.userId;
}

/** The account name defaults to the phone number, which is what residents sign in with. */
export function accountDraftOf(resident) {
  return { userName: (resident?.phone ?? '').trim(), password: '' };
}
