using ClosedXML.Excel;
using Microsoft.AspNetCore.Authorization;
using VBuilding.Billing;
using VBuilding.Buildings;
using VBuilding.Maintenance;
using VBuilding.Permissions;
using VBuilding.Reports.Dtos;
using Volo.Abp;
using Volo.Abp.Domain.Repositories;

namespace VBuilding.Reports;

/// <summary>
/// Read-only aggregations for the reports screen: revenue by month, revenue structure,
/// per-building collection rates and maintenance SLA figures.
/// </summary>
[Authorize(VBuildingPermissions.Reports.Default)]
public class ReportAppService : VBuildingAppService
{
    private readonly IRepository<Invoice, Guid> _invoiceRepository;
    private readonly IRepository<InvoiceItem, Guid> _invoiceItemRepository;
    private readonly IRepository<FeeType, Guid> _feeTypeRepository;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<MaintenanceRequest, Guid> _requestRepository;

    public ReportAppService(
        IRepository<Invoice, Guid> invoiceRepository,
        IRepository<InvoiceItem, Guid> invoiceItemRepository,
        IRepository<FeeType, Guid> feeTypeRepository,
        IRepository<Building, Guid> buildingRepository,
        IRepository<MaintenanceRequest, Guid> requestRepository)
    {
        _invoiceRepository = invoiceRepository;
        _invoiceItemRepository = invoiceItemRepository;
        _feeTypeRepository = feeTypeRepository;
        _buildingRepository = buildingRepository;
        _requestRepository = requestRepository;
    }

    public async Task<ReportOverviewDto> GetOverviewAsync(ReportFilterDto input)
    {
        var targetYear = input.Year ?? DateTime.UtcNow.Year;
        var buildingId = input.BuildingId;

        var invoices = (await _invoiceRepository.GetListAsync(i =>
                i.PeriodYear == targetYear && i.Status != InvoiceStatus.Cancelled))
            .Where(i => buildingId == null || i.BuildingId == buildingId)
            .ToList();

        var overview = new ReportOverviewDto
        {
            Year = targetYear,
            TotalRevenue = invoices.Sum(i => i.TotalAmount),
            CollectedRevenue = invoices.Sum(i => i.PaidAmount),
            MonthlyRevenue = BuildMonthlyRevenue(invoices, targetYear),
            RevenueByFeeType = await BuildRevenueByFeeTypeAsync(invoices),
            TopBuildings = await BuildTopBuildingsAsync(invoices),
            Maintenance = await BuildMaintenanceReportAsync(targetYear, buildingId)
        };

        overview.OutstandingRevenue = overview.TotalRevenue - overview.CollectedRevenue;
        overview.CollectionRate = overview.TotalRevenue == 0
            ? 0
            : Math.Round(overview.CollectedRevenue / overview.TotalRevenue * 100, 2);

        return overview;
    }

    /// <summary>
    /// Builds the Excel workbook of the yearly report. Not exposed directly over HTTP:
    /// ReportController streams it as a file download.
    /// </summary>
    [RemoteService(false)]
    [Authorize(VBuildingPermissions.Reports.Export)]
    public async Task<byte[]> BuildExcelAsync(ReportFilterDto input)
    {
        var overview = await GetOverviewAsync(input);

        using var workbook = new XLWorkbook();

        var summary = workbook.Worksheets.Add(L["Report:Summary"]);
        summary.Cell(1, 1).Value = L["Report:Year"].Value;
        summary.Cell(1, 2).Value = overview.Year;
        summary.Cell(2, 1).Value = L["Report:TotalRevenue"].Value;
        summary.Cell(2, 2).Value = overview.TotalRevenue;
        summary.Cell(3, 1).Value = L["Report:Collected"].Value;
        summary.Cell(3, 2).Value = overview.CollectedRevenue;
        summary.Cell(4, 1).Value = L["Report:Outstanding"].Value;
        summary.Cell(4, 2).Value = overview.OutstandingRevenue;
        summary.Cell(5, 1).Value = L["Report:CollectionRate"].Value;
        summary.Cell(5, 2).Value = overview.CollectionRate / 100;
        summary.Cell(5, 2).Style.NumberFormat.Format = "0.00%";
        summary.Range(1, 1, 5, 1).Style.Font.Bold = true;
        summary.Columns().AdjustToContents();

        var monthly = workbook.Worksheets.Add(L["Report:MonthlyRevenue"]);
        WriteHeader(monthly, new[]
        {
            L["Report:Month"].Value, L["Report:TotalRevenue"].Value,
            L["Report:Collected"].Value, L["Report:Outstanding"].Value
        });

        var row = 2;
        foreach (var month in overview.MonthlyRevenue)
        {
            monthly.Cell(row, 1).Value = $"{month.Month:00}/{month.Year}";
            monthly.Cell(row, 2).Value = month.TotalAmount;
            monthly.Cell(row, 3).Value = month.CollectedAmount;
            monthly.Cell(row, 4).Value = month.OutstandingAmount;
            row++;
        }
        monthly.Columns().AdjustToContents();

        var byBuilding = workbook.Worksheets.Add(L["Report:ByBuilding"]);
        WriteHeader(byBuilding, new[]
        {
            L["Report:Building"].Value, L["Report:TotalRevenue"].Value,
            L["Report:Collected"].Value, L["Report:Outstanding"].Value, L["Report:CollectionRate"].Value
        });

        row = 2;
        foreach (var building in overview.TopBuildings)
        {
            byBuilding.Cell(row, 1).Value = building.BuildingName;
            byBuilding.Cell(row, 2).Value = building.TotalAmount;
            byBuilding.Cell(row, 3).Value = building.CollectedAmount;
            byBuilding.Cell(row, 4).Value = building.OutstandingAmount;
            byBuilding.Cell(row, 5).Value = building.CollectionRate / 100;
            byBuilding.Cell(row, 5).Style.NumberFormat.Format = "0.00%";
            row++;
        }
        byBuilding.Columns().AdjustToContents();

        using var stream = new MemoryStream();
        workbook.SaveAs(stream);
        return stream.ToArray();
    }

    // ---------------- helpers ----------------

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

    private static List<MonthlyRevenueDto> BuildMonthlyRevenue(List<Invoice> invoices, int year) =>
        Enumerable.Range(1, 12).Select(month =>
        {
            var monthly = invoices.Where(i => i.PeriodMonth == month).ToList();
            var total = monthly.Sum(i => i.TotalAmount);
            var collected = monthly.Sum(i => i.PaidAmount);

            return new MonthlyRevenueDto
            {
                Year = year,
                Month = month,
                TotalAmount = total,
                CollectedAmount = collected,
                OutstandingAmount = total - collected
            };
        }).ToList();

    private async Task<List<RevenueByFeeTypeDto>> BuildRevenueByFeeTypeAsync(List<Invoice> invoices)
    {
        if (invoices.Count == 0) return new List<RevenueByFeeTypeDto>();

        var invoiceIds = invoices.Select(i => i.Id).ToList();
        var items = await _invoiceItemRepository.GetListAsync(i => invoiceIds.Contains(i.InvoiceId));
        var feeTypes = await _feeTypeRepository.GetListAsync();

        var total = items.Sum(i => i.Amount);

        return items
            .GroupBy(i => i.FeeTypeId)
            .Select(g => new RevenueByFeeTypeDto
            {
                FeeTypeId = g.Key,
                FeeTypeName = feeTypes.FirstOrDefault(f => f.Id == g.Key)?.Name ?? string.Empty,
                Amount = g.Sum(i => i.Amount),
                Percentage = total == 0 ? 0 : Math.Round(g.Sum(i => i.Amount) / total * 100, 2)
            })
            .OrderByDescending(x => x.Amount)
            .ToList();
    }

    private async Task<List<BuildingRevenueDto>> BuildTopBuildingsAsync(List<Invoice> invoices)
    {
        if (invoices.Count == 0) return new List<BuildingRevenueDto>();

        var buildings = await _buildingRepository.GetListAsync();

        return invoices
            .GroupBy(i => i.BuildingId)
            .Select(g =>
            {
                var total = g.Sum(i => i.TotalAmount);
                var collected = g.Sum(i => i.PaidAmount);

                return new BuildingRevenueDto
                {
                    BuildingId = g.Key,
                    BuildingName = buildings.FirstOrDefault(b => b.Id == g.Key)?.Name ?? string.Empty,
                    TotalAmount = total,
                    CollectedAmount = collected,
                    OutstandingAmount = total - collected,
                    CollectionRate = total == 0 ? 0 : Math.Round(collected / total * 100, 2)
                };
            })
            .OrderByDescending(x => x.TotalAmount)
            .Take(10)
            .ToList();
    }

    private async Task<MaintenanceReportDto> BuildMaintenanceReportAsync(int year, Guid? buildingId)
    {
        var requests = (await _requestRepository.GetListAsync(r => r.CreationTime.Year == year))
            .Where(r => buildingId == null || r.BuildingId == buildingId)
            .ToList();

        var completed = requests
            .Where(r => r.Status is MaintenanceStatus.Completed or MaintenanceStatus.Closed && r.CompletedAt != null)
            .ToList();

        var onTime = completed.Count(r => r.CompletedAt <= r.DueDate);

        return new MaintenanceReportDto
        {
            TotalCount = requests.Count,
            CompletedCount = completed.Count,
            OverdueCount = requests.Count(r => r.IsOverdue),
            SlaComplianceRate = completed.Count == 0
                ? 0
                : Math.Round((decimal)onTime / completed.Count * 100, 2),
            AverageResolutionHours = completed.Count == 0
                ? 0
                : Math.Round(completed.Average(r => (r.CompletedAt!.Value - r.CreationTime).TotalHours), 1)
        };
    }
}
