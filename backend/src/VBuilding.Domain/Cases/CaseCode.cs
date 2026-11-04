using System.Globalization;

namespace VBuilding.Cases;

/// <summary>
/// The human-readable case number, #yymmdd-xxx. The date comes first so that a column of codes
/// sorts by day as plain text, which keeps the order intact in an Excel export.
/// </summary>
public static class CaseCode
{
    /// <summary>
    /// The day in the number is the building's day, not the server's: a case raised at 6 am in
    /// Hanoi is still 23:00 UTC the night before. Vietnam has no daylight saving, so a fixed offset
    /// is exact and does not depend on how the host's time zone database names the zone.
    /// </summary>
    private static readonly TimeSpan LocalOffset = TimeSpan.FromHours(7);

    /// <summary>The part shared by every case raised on the same local day, e.g. #261030-.</summary>
    public static string DayPrefix(DateTime utc) =>
        VBuildingConsts.Cases.CodePrefix
        + utc.Add(LocalOffset).ToString("yyMMdd", CultureInfo.InvariantCulture)
        + "-";

    /// <summary>
    /// The daily sequence a code ends with, or 0 when there is none. Codes in the old
    /// VB-2026-000125 form never share a day prefix with a new one, so they never reach here.
    /// </summary>
    public static int SequenceOf(string? code)
    {
        var dash = code?.LastIndexOf('-') ?? -1;
        return dash >= 0 && int.TryParse(code.AsSpan(dash + 1), NumberStyles.None, CultureInfo.InvariantCulture, out var sequence)
            ? sequence
            : 0;
    }

    public static string Build(string dayPrefix, int sequence) =>
        dayPrefix + sequence.ToString(new string('0', VBuildingConsts.Cases.CodeSequenceDigits), CultureInfo.InvariantCulture);
}
