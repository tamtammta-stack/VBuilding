/**
 * The plain rules behind the dashboard: which slice of the year the chart shows, how the tiles
 * turn two counts into a percentage, and the enum value the occupied-apartment count filters on.
 *
 * Keeping them here means the hook can stay about fetching and the cards about rendering.
 */

/** Evaluated once at import: the screen is not open long enough for the year to roll over. */
export const CURRENT_YEAR = new Date().getFullYear();

/** Mirrors `ApartmentStatus.Occupied` in VBuilding.Domain. */
export const OCCUPIED_APARTMENT_STATUS = 1;

/** More than half a year of bars is unreadable at the height the dashboard gives the chart. */
const VISIBLE_MONTHS = 6;

/**
 * The last few months of the current year, oldest first.
 *
 * The series only ever covers the current year, so the window is simply cut at today: wrapping
 * around into the previous year would plot next winter's empty months first.
 */
export function recentRevenue(monthlyRevenue) {
  const month = new Date().getMonth() + 1;

  return (monthlyRevenue ?? [])
    .filter((row) => row.month <= month && row.month > month - VISIBLE_MONTHS)
    .map((row) => ({
      label: String(row.month).padStart(2, '0'),
      total: row.totalAmount,
      collected: row.collectedAmount,
    }));
}

/**
 * Null rather than zero when the apartment count is missing: the user may simply lack the
 * permission that fills it in, and a card claiming 0% occupancy would be a lie.
 */
export function occupancyRate(stats) {
  if (!(stats.apartments > 0)) return null;
  return Math.round(((stats.occupied ?? 0) / stats.apartments) * 100);
}

/** Recharts renders its tooltip outside the MUI tree, so the theme has to be handed to it. */
export function chartTooltipStyle(palette) {
  return {
    background: palette.background.paper,
    border: `1px solid ${palette.divider}`,
    borderRadius: 12,
  };
}
