/**
 * What a plan is made of, as plain functions: the catalogue screen, the feature editor and the
 * usage card on the dashboard all have to agree on which features exist, how each one is edited
 * and what it is called.
 *
 * The feature names live in `api/features.js` next to every other backend constant; this module
 * reads them rather than repeating them.
 */
import { F, TOGGLE_OFF, TOGGLE_ON, UNLIMITED_VALUE, toLimit } from '../../api/features';
import { fromDateTimeInput, toDateInput } from '../../utils/format';

/** How a feature is edited: a switch, or a number with an "unlimited" escape hatch. */
export const FEATURE_KIND = { toggle: 'toggle', number: 'number' };

/**
 * Every feature a plan can carry, in the order the editor shows them.
 *
 * `labelKey` is spelled out rather than derived from `name`: i18next splits keys on `.`, so
 * `features.VBuilding.Limits.MaxBuildings` would look for four nested objects.
 */
export const PLAN_FEATURES = [
  { name: F.limits.maxBuildings, kind: FEATURE_KIND.number, labelKey: 'features.maxBuildings' },
  { name: F.limits.maxApartments, kind: FEATURE_KIND.number, labelKey: 'features.maxApartments' },
  {
    name: F.limits.maxStaffAccounts,
    kind: FEATURE_KIND.number,
    labelKey: 'features.maxStaffAccounts',
  },
  { name: F.modules.reports, kind: FEATURE_KIND.toggle, labelKey: 'features.reports' },
  { name: F.modules.reportExport, kind: FEATURE_KIND.toggle, labelKey: 'features.reportExport' },
  { name: F.modules.invitations, kind: FEATURE_KIND.toggle, labelKey: 'features.invitations' },
  { name: F.modules.excelImport, kind: FEATURE_KIND.toggle, labelKey: 'features.excelImport' },
  {
    name: F.attachments.maxFileMegabytes,
    kind: FEATURE_KIND.number,
    labelKey: 'features.maxFileMegabytes',
  },
  { name: F.attachments.maxPerCase, kind: FEATURE_KIND.number, labelKey: 'features.maxPerCase' },
  {
    name: F.history.relatedWindowMonths,
    kind: FEATURE_KIND.number,
    labelKey: 'features.relatedWindowMonths',
  },
];

const LABEL_KEYS = new Map(PLAN_FEATURES.map((feature) => [feature.name, feature.labelKey]));

/**
 * A feature the plan does not list falls back to whatever the backend does with a missing value:
 * a module is off, a limit has no ceiling. A blank draft therefore shows exactly what saving it
 * would produce.
 */
function defaultValueOf(feature) {
  return feature.kind === FEATURE_KIND.toggle ? TOGGLE_OFF : UNLIMITED_VALUE;
}

/** The display name of a feature the server named — the usage card only knows the raw name. */
export function featureLabel(name, t) {
  const key = LABEL_KEYS.get(name);
  return key ? t(key) : name;
}

export function emptyPlanDraft() {
  return {
    code: '',
    name: '',
    description: '',
    monthlyPrice: 0,
    displayOrder: 0,
    isDefault: false,
    isActive: true,
    features: {},
  };
}

/** The plan as the dialog edits it: the feature list flattened to a name → value map. */
export function planDraftOf(plan) {
  const draft = emptyPlanDraft();
  if (!plan) return draft;

  return {
    ...draft,
    code: plan.code ?? '',
    name: plan.name ?? '',
    description: plan.description ?? '',
    monthlyPrice: plan.monthlyPrice ?? 0,
    displayOrder: plan.displayOrder ?? 0,
    isDefault: Boolean(plan.isDefault),
    isActive: Boolean(plan.isActive),
    features: Object.fromEntries(
      (plan.features ?? []).map((feature) => [feature.name, feature.value]),
    ),
  };
}

/** One row per feature for the editor, filled in from the draft. */
export function featureRowsOf(draft) {
  return PLAN_FEATURES.map((feature) => ({
    ...feature,
    value: draft.features?.[feature.name] ?? defaultValueOf(feature),
  }));
}

/**
 * Every feature value the API accepts is a string, and only two shapes of string: a module is
 * `"true"`/`"false"`, a limit is a whole number or `"-1"`. A number box somebody emptied is a
 * ceiling of zero — the only way to ask for no ceiling at all is the unlimited checkbox.
 */
function normalizedValueOf(feature, value) {
  if (feature.kind === FEATURE_KIND.toggle) return value === TOGGLE_ON ? TOGGLE_ON : TOGGLE_OFF;

  const limit = toLimit(value);
  return limit === null ? UNLIMITED_VALUE : String(Math.trunc(limit));
}

/**
 * The draft as the API wants it. The whole feature list is sent every time, so a feature the
 * author never touched still arrives with an explicit value rather than being left to a default.
 */
export function planPayloadOf(draft) {
  return {
    code: draft.code.trim(),
    name: draft.name.trim(),
    description: draft.description.trim(),
    monthlyPrice: Number(draft.monthlyPrice) || 0,
    displayOrder: Number(draft.displayOrder) || 0,
    isDefault: Boolean(draft.isDefault),
    isActive: Boolean(draft.isActive),
    features: featureRowsOf(draft).map((row) => ({
      name: row.name,
      value: normalizedValueOf(row, row.value),
    })),
  };
}

/** The assignment form, opened on a tenant that may already be on a plan. */
export function assignDraftOf(subscription) {
  return {
    planId: subscription?.planId ?? '',
    expiresAt: toDateInput(subscription?.expiresAt),
    note: subscription?.note ?? '',
  };
}

/** An empty expiry means the subscription never lapses, which the API spells as `null`. */
export function assignPayloadOf(tenantId, draft) {
  return {
    tenantId,
    planId: draft.planId,
    expiresAt: fromDateTimeInput(draft.expiresAt),
    note: draft.note.trim() || null,
  };
}
