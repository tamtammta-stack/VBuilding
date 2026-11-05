import { VACANT_APARTMENT_STATUS } from '../../api/enums';

/**
 * The pure rules of the apartment screen: the shape of its two forms and the payloads they post.
 * Kept out of the components so the dialogs, the hook and the table cannot drift apart.
 *
 * The numbers mirror `ApartmentStatus` in VBuilding.Domain.
 */

const OWNER_OCCUPIED_STATUS = 1;

/**
 * The status filter has one more choice than the enum: "occupied, any kind". It is sent as a
 * separate flag because the API filters by one exact status otherwise.
 */
export const OCCUPIED_FILTER = 'occupied';

export const NO_CARDS = { elevator: 0, car: 0, motorbike: 0, bicycle: 0 };

/** The order reception quotes them in, which is also the order of the form boxes. */
export const CARD_KINDS = ['elevator', 'car', 'motorbike', 'bicycle'];

/** A hand-added apartment almost always has someone in it already, so it defaults to occupied. */
export const EMPTY_APARTMENT = {
  floorId: '',
  code: '',
  area: 0,
  bedroomCount: 1,
  status: OWNER_OCCUPIED_STATUS,
  cards: NO_CARDS,
};

/** Query parameters for the status filter, which may be an enum value or `OCCUPIED_FILTER`. */
export function statusFilterParams(status) {
  if (status === OCCUPIED_FILTER) return { IsOccupied: true };
  return { Status: status };
}

/** True for every lived-in status, the way management counts occupancy. */
export function isOccupied(status) {
  return status !== VACANT_APARTMENT_STATUS;
}

/**
 * The status as two words at most, "Occupied · Rented out": the first is what management asks
 * about, the second is the detail. Vacant has no detail.
 */
export function statusLabel(status, t) {
  const detail = t(`enums.apartmentStatus.${status}`);
  return isOccupied(status) ? `${t('apartments.occupied')} · ${detail}` : detail;
}

/** "Elevator 2 · Car 1", leaving out kinds with no card, or empty when there are none at all. */
export function cardsLabel(cards, t) {
  return CARD_KINDS.filter((kind) => cards?.[kind] > 0)
    .map((kind) => `${t(`apartments.${kind}CardsShort`)} ${cards[kind]}`)
    .join(' · ');
}

/** A ten-storey block of four apartments per floor covers the common case in a single click. */
export const DEFAULT_GENERATION = {
  fromLevel: 1,
  toLevel: 10,
  apartmentsPerFloor: 4,
  codePrefix: 'A',
};

/** `apartment` is null when the dialog was opened to add one; it then lands on the first floor. */
export function apartmentDraftOf(apartment, defaultFloorId) {
  if (!apartment) return { ...EMPTY_APARTMENT, floorId: defaultFloorId ?? '' };

  return {
    id: apartment.id,
    floorId: apartment.floorId,
    code: apartment.code,
    area: apartment.area,
    bedroomCount: apartment.bedroomCount,
    status: apartment.status,
    cards: { ...NO_CARDS, ...apartment.cards },
  };
}

/** The number boxes hand back strings, and the API rejects those. */
export function apartmentPayloadOf(draft) {
  return {
    ...draft,
    area: Number(draft.area) || 0,
    bedroomCount: Number(draft.bedroomCount) || 0,
    cards: Object.fromEntries(CARD_KINDS.map((kind) => [kind, Number(draft.cards?.[kind]) || 0])),
  };
}

/** Same conversion for the bulk form, which creates floors and their apartments in one call. */
export function generationPayloadOf(buildingId, draft) {
  return {
    buildingId,
    ...draft,
    fromLevel: Number(draft.fromLevel),
    toLevel: Number(draft.toLevel),
    apartmentsPerFloor: Number(draft.apartmentsPerFloor),
  };
}

/** Area is unknown for many imported apartments; an empty cell reads better than "0 m²". */
export function areaLabel(area) {
  return area > 0 ? `${area} m²` : '';
}
