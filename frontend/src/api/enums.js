import i18n from '../i18n';

// Enum values mirror the backend (VBuilding.Domain). Labels come from the
// translation files so every screen shows them in the selected language.

export const ApartmentStatusValues = [0, 1, 2, 3];
export const ResidentTypeValues = [0, 1, 2, 3];
export const GenderValues = [0, 1, 2];
export const VehicleTypeValues = [0, 1, 2, 3, 9];
export const FeeCalculationValues = [0, 1, 2, 3];
export const InvoiceStatusValues = [0, 1, 2, 3, 4, 9];
export const PaymentMethodValues = [0, 1, 2, 3, 9];
export const MaintenanceCategoryValues = [0, 1, 2, 3, 4, 5, 6, 9];
export const MaintenancePriorityValues = [0, 1, 2, 3];
export const MaintenanceStatusValues = [0, 1, 2, 3, 8, 9];

export const ApartmentStatusColor = {
  0: 'default',
  1: 'success',
  2: 'info',
  3: 'warning',
};

export const InvoiceStatusColor = {
  0: 'default',
  1: 'info',
  2: 'warning',
  3: 'success',
  4: 'error',
  9: 'default',
};

export const MaintenancePriorityColor = {
  0: 'default',
  1: 'warning',
  2: 'error',
  3: 'error',
};

export const MaintenanceStatusColor = {
  0: 'info',
  1: 'warning',
  2: 'warning',
  3: 'success',
  8: 'default',
  9: 'default',
};

/** Builds `[{ value, label }]` for a MUI select, translated on the fly. */
export function enumOptions(t, group, values) {
  return values.map((value) => ({ value, label: t(`enums.${group}.${value}`) }));
}

/** Formats an amount as Vietnamese dong, e.g. 312.450.000 đ. */
export function formatCurrency(value) {
  if (value == null) return '';
  return new Intl.NumberFormat(i18n.language === 'en' ? 'en-US' : 'vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value);
}

/** Compact form used inside charts, e.g. 312,4 M. */
export function formatCompact(value) {
  if (value == null) return '';
  return new Intl.NumberFormat(i18n.language === 'en' ? 'en-US' : 'vi-VN', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

/** Formats a date and time, used on activity lists. */
export function formatDateTime(value) {
  return value
    ? new Date(value).toLocaleString(i18n.language === 'en' ? 'en-GB' : 'vi-VN', {
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : '';
}

/** Formats a date using the locale currently selected in i18n. */
export function formatDate(value) {
  return value ? new Date(value).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'vi-VN') : '';
}
