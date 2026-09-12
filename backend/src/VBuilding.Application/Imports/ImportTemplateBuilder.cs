using ClosedXML.Excel;
using Microsoft.Extensions.Localization;
using VBuilding.Localization;
using Volo.Abp.DependencyInjection;

namespace VBuilding.Imports;

/// <summary>
/// Builds the blank Excel workbooks offered for download before an import. Templates are
/// generated in the culture of the current request, so a Vietnamese user downloads a Vietnamese
/// sheet and an English user an English one.
/// </summary>
public class ImportTemplateBuilder : ITransientDependency
{
    /// <summary>Column keys of the apartment template, resolved through the localization resource.</summary>
    private static readonly string[] ApartmentColumnKeys =
    {
        "ImportColumn:FloorLevel", "ImportColumn:ApartmentCode", "ImportColumn:Area",
        "ImportColumn:BedroomCount", "ImportColumn:ApartmentStatus"
    };

    /// <summary>Column keys of the resident template, resolved through the localization resource.</summary>
    private static readonly string[] ResidentColumnKeys =
    {
        "ImportColumn:ApartmentCode", "ImportColumn:FullName", "ImportColumn:Phone", "ImportColumn:Email",
        "ImportColumn:IdentityNumber", "ImportColumn:DateOfBirth", "ImportColumn:Gender",
        "ImportColumn:ResidentType", "ImportColumn:RelationshipToOwner", "ImportColumn:IsPrimaryContact"
    };

    private readonly IStringLocalizer<VBuildingResource> _localizer;

    public ImportTemplateBuilder(IStringLocalizer<VBuildingResource> localizer)
    {
        _localizer = localizer;
    }

    public byte[] BuildApartmentTemplate() => Build(
        _localizer["ImportSheet:Apartments"],
        ApartmentColumnKeys.Select(key => _localizer[key].Value).ToArray(),
        new[]
        {
            new object[] { 1, "A01.01", 75.5, 2, _localizer["ApartmentStatus:Occupied"].Value },
            new object[] { 1, "A01.02", 68.0, 2, _localizer["ApartmentStatus:Vacant"].Value }
        });

    public byte[] BuildResidentTemplate() => Build(
        _localizer["ImportSheet:Residents"],
        ResidentColumnKeys.Select(key => _localizer[key].Value).ToArray(),
        new[]
        {
            new object[] { "A01.01", "Nguyen Van A", "0901234567", "a@example.com", "079xxxxxxxxx",
                           "01/01/1990", _localizer["Gender:Male"].Value,
                           _localizer["ResidentType:Owner"].Value, "", "x" },
            new object[] { "A01.01", "Tran Thi B", "0907654321", "", "",
                           "05/06/1992", _localizer["Gender:Female"].Value,
                           _localizer["ResidentType:FamilyMember"].Value, "", "" }
        });

    // ---------------- helpers ----------------

    private static byte[] Build(string sheetName, string[] columns, IEnumerable<object[]> samples)
    {
        using var workbook = new XLWorkbook();
        var sheet = workbook.Worksheets.Add(sheetName);

        for (var i = 0; i < columns.Length; i++)
        {
            var cell = sheet.Cell(1, i + 1);
            cell.Value = columns[i];
            cell.Style.Font.Bold = true;
            cell.Style.Fill.BackgroundColor = XLColor.LightGray;
        }

        var rowIndex = 2;
        foreach (var sample in samples)
        {
            for (var i = 0; i < sample.Length; i++)
                sheet.Cell(rowIndex, i + 1).Value = XLCellValue.FromObject(sample[i]);
            rowIndex++;
        }

        sheet.Columns().AdjustToContents();
        sheet.SheetView.FreezeRows(1);

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }
}
