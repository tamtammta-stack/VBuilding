import i18n from '../i18n';

// Enum values mirror the backend (VBuilding.Domain). Labels come from the
// translation files so every screen shows them in the selected language.

export const ApartmentStatusValues = [0, 1, 2, 3];
export const ResidentTypeValues = [0, 1, 2, 3];
export const GenderValues = [0, 1, 2];
export const VehicleTypeValues = [0, 1, 2, 3, 9];

export const ApartmentStatusColor = {
  0: 'default',
  1: 'success',
  2: 'info',
  3: 'warning',
};

/** Builds `[{ value, label }]` for a MUI select, translated on the fly. */
export function enumOptions(t, group, values) {
  return values.map((value) => ({ value, label: t(`enums.${group}.${value}`) }));
}

/** Formats a date using the locale currently selected in i18n. */
export function formatDate(value) {
  return value ? new Date(value).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'vi-VN') : '';
}
