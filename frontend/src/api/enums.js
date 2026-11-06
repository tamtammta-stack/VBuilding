import i18n from '../i18n';

// Enum values mirror the backend (VBuilding.Domain). Labels come from the
// translation files so every screen shows them in the selected language.

export const ApartmentStatusValues = [0, 1, 2, 3];
/** Mirrors `ApartmentStatus.Vacant`; every other value means somebody lives there. */
export const VACANT_APARTMENT_STATUS = 0;
/** The lived-in statuses, in the order the forms list them under "occupied". */
export const OccupiedApartmentStatusValues = [1, 2, 3];
export const ResidentTypeValues = [0, 1, 2, 3];
export const GenderValues = [0, 1, 2];
export const VehicleTypeValues = [0, 1, 2, 3, 9];
export const FeeCalculationValues = [0, 1, 2, 3];
export const InvoiceStatusValues = [0, 1, 2, 3, 4, 9];
export const PaymentMethodValues = [0, 1, 2, 3, 9];
export const CaseTypeValues = [0, 1, 2];
export const CasePriorityValues = [0, 1, 2];
export const CaseStatusValues = [0, 1, 2, 3, 4, 5, 6, 7, 9];
export const CaseVerificationResultValues = [0, 1, 2, 3];
export const HandlingDepartmentValues = [0, 1, 2, 3, 9];
export const ReporterKindValues = [0, 1, 2, 3, 4, 9];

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

export const CasePriorityColor = {
  0: 'default',
  1: 'warning',
  2: 'error',
};

/**
 * One colour per case status. Waiting states stay neutral on purpose: a case parked on a
 * contractor is not a failure, and colouring it like one would drown the rows that are.
 */
export const CaseStatusColor = {
  0: 'info',
  1: 'primary',
  2: 'warning',
  3: 'warning',
  4: 'default',
  5: 'warning',
  6: 'success',
  7: 'default',
  9: 'error',
};

/** Builds `[{ value, label }]` for a MUI select, translated on the fly. */
export function enumOptions(t, group, values) {
  return values.map((value) => ({ value, label: t(`enums.${group}.${value}`) }));
}

/**
 * Compact form used inside charts, e.g. 312,4 M.
 *
 * The currency and date formatters that used to live here moved to `utils/format.js`, which takes
 * the language as an argument instead of reading module state and corrects the missing UTC offset
 * on API timestamps. This one stays because charts have no access to the render-time language.
 */
export function formatCompact(value) {
  if (value == null) return '';
  return new Intl.NumberFormat(i18n.language === 'en' ? 'en-US' : 'vi-VN', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}
