/**
 * Feature names as defined on the backend by the SaaS plan definition. A plan carries one value
 * per feature and `GET /api/auth/me` hands the caller's values back as a flat dictionary, so the
 * screens compare against these constants exactly the way they compare against `P` in
 * `permissions.js` — never against a string written inline.
 *
 * Two shapes of value travel over the wire, both as strings: a module is `"true"` or `"false"`,
 * a limit is a whole number where `"-1"` means there is no ceiling.
 */
export const F = {
  limits: {
    maxBuildings: 'VBuilding.Limits.MaxBuildings',
    maxApartments: 'VBuilding.Limits.MaxApartments',
    maxStaffAccounts: 'VBuilding.Limits.MaxStaffAccounts',
  },
  modules: {
    reports: 'VBuilding.Modules.Reports',
    reportExport: 'VBuilding.Modules.ReportExport',
    invitations: 'VBuilding.Modules.Invitations',
    excelImport: 'VBuilding.Modules.ExcelImport',
  },
  attachments: {
    maxFileMegabytes: 'VBuilding.Attachments.MaxFileMegabytes',
    maxPerCase: 'VBuilding.Attachments.MaxPerCase',
  },
  history: {
    relatedWindowMonths: 'VBuilding.History.RelatedWindowMonths',
  },
};

/** What a numeric feature carries when the plan promises no ceiling at all. */
export const UNLIMITED_VALUE = '-1';

/** The two values a module feature can hold. */
export const TOGGLE_ON = 'true';
export const TOGGLE_OFF = 'false';

/**
 * The ceiling a limit feature stands for, or `null` when there is none.
 *
 * A missing value counts as unlimited on purpose: the backend reads an absent limit the same way,
 * so a plan that simply does not mention `MaxBuildings` is not silently capped at zero here. An
 * empty string is a different case — that is an editor box somebody cleared, and it reads as 0.
 */
export function toLimit(value) {
  if (value === null || value === undefined) return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

/** `-1` and a missing value mean the same thing: no ceiling. */
export function isUnlimited(value) {
  return toLimit(value) === null;
}
