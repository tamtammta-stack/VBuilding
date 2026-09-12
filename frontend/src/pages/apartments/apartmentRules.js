/**
 * The pure rules of the apartment screen: the shape of its two forms and the payloads they post.
 * Kept out of the components so the dialogs, the hook and the table cannot drift apart.
 *
 * The numbers mirror `ApartmentStatus` in VBuilding.Domain.
 */

const OCCUPIED_STATUS = 1;

/** A hand-added apartment almost always has someone in it already, so it defaults to occupied. */
export const EMPTY_APARTMENT = {
  floorId: '',
  code: '',
  area: 0,
  bedroomCount: 1,
  status: OCCUPIED_STATUS,
};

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
  };
}

/** The number boxes hand back strings, and the API rejects those. */
export function apartmentPayloadOf(draft) {
  return {
    ...draft,
    area: Number(draft.area) || 0,
    bedroomCount: Number(draft.bedroomCount) || 0,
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
