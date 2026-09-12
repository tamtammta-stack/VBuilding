using ClosedXML.Excel;
using Microsoft.Extensions.Localization;
using VBuilding.Localization;
using VBuilding.Reports.Dtos;
using Volo.Abp.DependencyInjection;

namespace VBuilding.Reports;

/// <summary>
/// Renders a report overview as the workbook the export endpoint streams back. Sheet names and
/// headers go through the localization resource, so the file matches the language of the request.
/// </summary>
public class ReportWorkbookBuilder : ITransientDependency
{
    /// <summary>Rates travel in the DTOs as 0-100 but are written as Excel percentages, hence the /100.</summary>
    private const string PercentFormat = "0.00%";

    private readonly IStringLocalizer<VBuildingResource> _localizer;

    public ReportWorkbookBuilder(IStringLocalizer<VBuildingResource> localizer)
    {
        _localizer = localizer;
    }

    /// <summary>Sheet order mirrors the reports screen so the export reads like what is on display.</summary>
    public byte[] Build(ReportOverviewDto overview)
    {
        using var workbook = new XLWorkbook();

        WriteSummarySheet(workbook, overview);
        WriteMonthlySheet(workbook, overview);
        WriteBuildingSheet(workbook, overview);
        WriteFeeTypeSheet(workbook, overview);
        WriteCaseSheet(workbook, overview);

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }

    // ---------------- helpers ----------------

    private void WriteSummarySheet(XLWorkbook workbook, ReportOverviewDto overview)
    {
        var sheet = workbook.Worksheets.Add(_localizer["Report:Summary"]);

        sheet.Cell(1, 1).Value = _localizer["Report:Year"].Value;
        sheet.Cell(1, 2).Value = overview.Year;
        sheet.Cell(2, 1).Value = _localizer["Report:TotalRevenue"].Value;
        sheet.Cell(2, 2).Value = overview.TotalRevenue;
        sheet.Cell(3, 1).Value = _localizer["Report:Collected"].Value;
        sheet.Cell(3, 2).Value = overview.CollectedRevenue;
        sheet.Cell(4, 1).Value = _localizer["Report:Outstanding"].Value;
        sheet.Cell(4, 2).Value = overview.OutstandingRevenue;
        sheet.Cell(5, 1).Value = _localizer["Report:CollectionRate"].Value;
        sheet.Cell(5, 2).Value = overview.CollectionRate / 100;
        sheet.Cell(5, 2).Style.NumberFormat.Format = PercentFormat;
        sheet.Range(1, 1, 5, 1).Style.Font.Bold = true;
        sheet.Columns().AdjustToContents();
    }

    private void WriteMonthlySheet(XLWorkbook workbook, ReportOverviewDto overview)
    {
        var sheet = workbook.Worksheets.Add(_localizer["Report:MonthlyRevenue"]);
        WriteHeader(sheet, new[]
        {
            _localizer["Report:Month"].Value, _localizer["Report:TotalRevenue"].Value,
            _localizer["Report:Collected"].Value, _localizer["Report:Outstanding"].Value
        });

        var row = 2;
        foreach (var month in overview.MonthlyRevenue)
        {
            sheet.Cell(row, 1).Value = $"{month.Month:00}/{month.Year}";
            sheet.Cell(row, 2).Value = month.TotalAmount;
            sheet.Cell(row, 3).Value = month.CollectedAmount;
            sheet.Cell(row, 4).Value = month.OutstandingAmount;
            row++;
        }

        sheet.Columns().AdjustToContents();
    }

    private void WriteBuildingSheet(XLWorkbook workbook, ReportOverviewDto overview)
    {
        var sheet = workbook.Worksheets.Add(_localizer["Report:ByBuilding"]);
        WriteHeader(sheet, new[]
        {
            _localizer["Report:Building"].Value, _localizer["Report:TotalRevenue"].Value,
            _localizer["Report:Collected"].Value, _localizer["Report:Outstanding"].Value,
            _localizer["Report:CollectionRate"].Value
        });

        var row = 2;
        foreach (var building in overview.TopBuildings)
        {
            sheet.Cell(row, 1).Value = building.BuildingName;
            sheet.Cell(row, 2).Value = building.TotalAmount;
            sheet.Cell(row, 3).Value = building.CollectedAmount;
            sheet.Cell(row, 4).Value = building.OutstandingAmount;
            sheet.Cell(row, 5).Value = building.CollectionRate / 100;
            sheet.Cell(row, 5).Style.NumberFormat.Format = PercentFormat;
            row++;
        }

        sheet.Columns().AdjustToContents();
    }

    /// <summary>
    /// The doughnut on screen gets its own sheet, otherwise the export would not match
    /// what the user is looking at.
    /// </summary>
    private void WriteFeeTypeSheet(XLWorkbook workbook, ReportOverviewDto overview)
    {
        var sheet = workbook.Worksheets.Add(_localizer["Report:ByFeeType"]);
        WriteHeader(sheet, new[]
        {
            _localizer["Report:FeeType"].Value, _localizer["Report:TotalRevenue"].Value,
            _localizer["Report:Share"].Value
        });

        var row = 2;
        foreach (var feeType in overview.RevenueByFeeType)
        {
            sheet.Cell(row, 1).Value = feeType.FeeTypeName;
            sheet.Cell(row, 2).Value = feeType.Amount;
            sheet.Cell(row, 3).Value = feeType.Percentage / 100;
            sheet.Cell(row, 3).Style.NumberFormat.Format = PercentFormat;
            row++;
        }

        sheet.Columns().AdjustToContents();
    }

    private void WriteCaseSheet(XLWorkbook workbook, ReportOverviewDto overview)
    {
        var sheet = workbook.Worksheets.Add(_localizer["Report:Cases"]);

        sheet.Cell(1, 1).Value = _localizer["Report:TotalCases"].Value;
        sheet.Cell(1, 2).Value = overview.Cases.TotalCount;
        sheet.Cell(2, 1).Value = _localizer["Report:ResolvedCases"].Value;
        sheet.Cell(2, 2).Value = overview.Cases.CompletedCount;
        sheet.Cell(3, 1).Value = _localizer["Report:OverdueCases"].Value;
        sheet.Cell(3, 2).Value = overview.Cases.OverdueCount;
        sheet.Cell(4, 1).Value = _localizer["Report:SlaCompliance"].Value;
        sheet.Cell(4, 2).Value = overview.Cases.SlaComplianceRate / 100;
        sheet.Cell(4, 2).Style.NumberFormat.Format = PercentFormat;
        sheet.Cell(5, 1).Value = _localizer["Report:AverageResolutionHours"].Value;
        sheet.Cell(5, 2).Value = overview.Cases.AverageResolutionHours;
        sheet.Range(1, 1, 5, 1).Style.Font.Bold = true;
        sheet.Columns().AdjustToContents();
    }

    private static void WriteHeader(IXLWorksheet sheet, string[] headers)
    {
        for (var i = 0; i < headers.Length; i++)
        {
            var cell = sheet.Cell(1, i + 1);
            cell.Value = headers[i];
            cell.Style.Font.Bold = true;
            cell.Style.Fill.BackgroundColor = XLColor.LightGray;
        }

        sheet.SheetView.FreezeRows(1);
    }
}
