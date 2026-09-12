using System.Globalization;
using ClosedXML.Excel;
using VBuilding.Buildings;
using VBuilding.Residents;

namespace VBuilding.Imports;

/// <summary>
/// Reads and coerces the cells of an uploaded sheet. Pure functions with no framework
/// dependency, so the import service is left with the persistence rules only.
/// </summary>
public static class ExcelCellParser
{
    /// <summary>Date spellings accepted besides a real Excel date cell.</summary>
    private static readonly string[] DateFormats = { "dd/MM/yyyy", "d/M/yyyy", "yyyy-MM-dd", "dd-MM-yyyy" };

    /// <summary>
    /// Reads from row 2 (skipping the header) and keeps the real row number for error reporting.
    /// Returns worksheet IXLRow values so column indexes are always counted from column A.
    /// </summary>
    public static IEnumerable<(IXLRow Row, int Index)> ReadRows(Stream file)
    {
        using var workbook = new XLWorkbook(file);
        var sheet = workbook.Worksheets.First();
        var range = sheet.RangeUsed();
        if (range is null) yield break;

        var lastRow = range.RangeAddress.LastAddress.RowNumber;
        for (var rowNumber = 2; rowNumber <= lastRow; rowNumber++)
        {
            var row = sheet.Row(rowNumber);
            if (row.IsEmpty()) continue;
            yield return (row, rowNumber);
        }
    }

    public static string Text(IXLRow row, int column) => row.Cell(column + 1).GetString().Trim();

    public static string? TextOrNull(IXLRow row, int column)
    {
        var text = Text(row, column);
        return text.IsNullOrWhiteSpace() ? null : text;
    }

    public static int? ParseInt(IXLRow row, int column) =>
        int.TryParse(Text(row, column), out var value) ? value : null;

    public static decimal? ParseDecimal(IXLRow row, int column)
    {
        var text = Text(row, column).Replace(",", ".");
        return decimal.TryParse(text, NumberStyles.Any, CultureInfo.InvariantCulture, out var value)
            ? value
            : null;
    }

    public static DateTime? ParseDate(IXLRow row, int column)
    {
        var cell = row.Cell(column + 1);
        if (cell.DataType == XLDataType.DateTime && cell.TryGetValue<DateTime>(out var dt)) return dt;

        var text = cell.GetString().Trim();
        if (text.IsNullOrEmpty()) return null;

        return DateTime.TryParseExact(text, DateFormats, CultureInfo.InvariantCulture,
            DateTimeStyles.None, out var parsed) ? parsed : null;
    }

    /// <summary>An "x" in the column is the tick mark used by the templates we hand out.</summary>
    public static bool ParseFlag(IXLRow row, int column) =>
        Text(row, column).Equals("x", StringComparison.OrdinalIgnoreCase);

    /// <summary>
    /// Accepts both Vietnamese and English labels, matched loosely, so a sheet filled in
    /// either language works — including the exact wording written into our own template.
    /// </summary>
    public static ApartmentStatus ParseStatus(string text)
    {
        var value = text.ToLowerInvariant().Trim();

        // An empty status column means the apartment has not been handed over yet.
        if (value.IsNullOrEmpty()) return ApartmentStatus.Vacant;

        if (Matches(value, "trống", "trong", "vacant")) return ApartmentStatus.Vacant;
        if (Matches(value, "cho thuê", "cho thue", "renting", "rented")) return ApartmentStatus.Renting;
        if (Matches(value, "sửa chữa", "sua chua", "repair")) return ApartmentStatus.UnderRepair;

        return ApartmentStatus.Occupied;
    }

    public static Gender ParseGender(string text)
    {
        var value = text.ToLowerInvariant().Trim();

        // Female is tested first: "female" contains "male", and single letters are
        // compared exactly so "nam" does not swallow other words.
        if (Matches(value, "nữ", "nu", "female") || value == "f") return Gender.Female;
        if (Matches(value, "nam", "male") || value == "m") return Gender.Male;

        return Gender.Unknown;
    }

    public static ResidentType ParseResidentType(string text)
    {
        var value = text.ToLowerInvariant().Trim();

        if (Matches(value, "người thuê", "nguoi thue", "tenant")) return ResidentType.Tenant;
        if (Matches(value, "thành viên", "thanh vien", "member")) return ResidentType.FamilyMember;
        if (Matches(value, "ủy quyền", "uy quyen", "authorized")) return ResidentType.Authorized;

        return ResidentType.Owner;
    }

    /// <summary>
    /// Cuts a value to the column length so one over-long cell cannot fail the whole batch
    /// at SaveChanges, long after the row-level error handling has finished.
    /// </summary>
    public static string? Truncate(string? value, int maxLength) =>
        value is null || value.Length <= maxLength ? value : value[..maxLength];

    /// <summary>True when the cell equals or contains any of the accepted spellings.</summary>
    private static bool Matches(string value, params string[] candidates) =>
        candidates.Any(candidate => value == candidate || value.Contains(candidate, StringComparison.Ordinal));
}
