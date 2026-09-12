/**
 * The shaping the reports screen applies to one overview payload, as plain functions.
 *
 * Recharts wants flat arrays and explicit colours while the API answers with a nested DTO, so the
 * translation between the two lives here instead of inside the chart components, where it would be
 * re-implemented per chart and impossible to reason about on its own.
 */

/** Evaluated once at import: the screen is not open long enough for the year to roll over. */
export const CURRENT_YEAR = new Date().getFullYear();

/** The years offered by the year filter, newest first. */
export function recentYears(count) {
  return Array.from({ length: count }, (_, index) => CURRENT_YEAR - index);
}

/** Bars are labelled `MM` so the axis reads like every other period label in the app. */
export function monthlySeries(overview) {
  return (overview?.monthlyRevenue ?? []).map((row) => ({
    label: String(row.month).padStart(2, '0'),
    total: row.totalAmount,
    collected: row.collectedAmount,
  }));
}

export function revenueSlices(overview) {
  return overview?.revenueByFeeType ?? [];
}

/** The table shows a position column, and a row has to carry it because rows are rendered alone. */
export function rankedBuildings(overview) {
  return (overview?.topBuildings ?? []).map((building, index) => ({
    ...building,
    rank: index + 1,
  }));
}

/**
 * Slice colours are taken from the live palette rather than hard-coded, so the doughnut keeps
 * matching whichever accent colour the user picked on the settings screen.
 */
export function sliceColors(palette) {
  return [
    palette.primary.main,
    palette.success.main,
    palette.warning.main,
    palette.info?.main ?? palette.secondary.main,
    palette.error.main,
  ];
}

/** Recharts renders its tooltip outside the MUI tree, so the theme has to be handed to it. */
export function chartTooltipStyle(palette) {
  return {
    background: palette.background.paper,
    border: `1px solid ${palette.divider}`,
    borderRadius: 12,
  };
}

/**
 * The report answers with zeroes rather than with nothing, so an empty year is recognised by what
 * it produced and not by a missing payload.
 *
 * Both halves of the screen count: a building that raised cases but issued no invoices has a
 * populated case panel, and announcing "no data" above it would be plainly wrong.
 */
export function hasReportData(overview) {
  return (overview?.totalRevenue ?? 0) > 0 || (overview?.cases?.totalCount ?? 0) > 0;
}
