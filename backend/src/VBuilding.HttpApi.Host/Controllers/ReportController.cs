using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VBuilding.Permissions;
using VBuilding.Reports;
using VBuilding.Reports.Dtos;
using Volo.Abp;
using Volo.Abp.AspNetCore.Mvc;

namespace VBuilding.Controllers;

/// <summary>
/// Streams the yearly report as an Excel file. Everything else about reports is
/// served by the auto-generated controller of ReportAppService.
/// </summary>
[RemoteService]
[Authorize(VBuildingPermissions.Reports.Export)]
[Route("api/reports")]
public class ReportController : AbpControllerBase
{
    private const string ExcelContentType =
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    private readonly ReportAppService _reportAppService;

    public ReportController(ReportAppService reportAppService)
    {
        _reportAppService = reportAppService;
        LocalizationResource = typeof(Localization.VBuildingResource);
    }

    [HttpGet("export")]
    public async Task<IActionResult> ExportAsync([FromQuery] int? year, [FromQuery] Guid? buildingId)
    {
        var content = await _reportAppService.BuildExcelAsync(
            new ReportFilterDto { Year = year, BuildingId = buildingId });
        var fileName = $"vbuilding-report-{year ?? DateTime.UtcNow.Year}.xlsx";

        return File(content, ExcelContentType, fileName);
    }
}
