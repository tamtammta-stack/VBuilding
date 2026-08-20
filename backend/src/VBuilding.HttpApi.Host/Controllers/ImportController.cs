using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VBuilding.Imports;
using VBuilding.Permissions;
using VBuilding.Imports.Dtos;
using Volo.Abp;
using Volo.Abp.AspNetCore.Mvc;

namespace VBuilding.Controllers;

/// <summary>
/// Bọc ImportAppService để nhận file upload — phần duy nhất cần controller viết tay,
/// các nghiệp vụ còn lại đã được ABP tự sinh controller từ AppService.
/// </summary>
[RemoteService]
[Authorize(VBuildingPermissions.Import.Default)]
[Route("api/import")]
public class ImportController : AbpControllerBase
{
    private const long MaxFileSize = 10 * 1024 * 1024;
    private const string ExcelContentType =
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

    private readonly ImportAppService _importAppService;

    public ImportController(ImportAppService importAppService)
    {
        _importAppService = importAppService;
        LocalizationResource = typeof(Localization.VBuildingResource);
    }

    [HttpGet("apartments/template")]
    public IActionResult GetApartmentTemplate() =>
        File(_importAppService.BuildApartmentTemplate(), ExcelContentType, "mau-can-ho.xlsx");

    [HttpGet("residents/template")]
    public IActionResult GetResidentTemplate() =>
        File(_importAppService.BuildResidentTemplate(), ExcelContentType, "mau-cu-dan.xlsx");

    [HttpPost("apartments")]
    [RequestSizeLimit(MaxFileSize)]
    public async Task<ImportResultDto> ImportApartmentsAsync([FromQuery] Guid buildingId, IFormFile file)
    {
        ValidateFile(file);
        await using var stream = file.OpenReadStream();
        return await _importAppService.ImportApartmentsAsync(buildingId, stream);
    }

    [HttpPost("residents")]
    [RequestSizeLimit(MaxFileSize)]
    public async Task<ImportResultDto> ImportResidentsAsync([FromQuery] Guid buildingId, IFormFile file)
    {
        ValidateFile(file);
        await using var stream = file.OpenReadStream();
        return await _importAppService.ImportResidentsAsync(buildingId, stream);
    }

    private void ValidateFile(IFormFile? file)
    {
        if (file is null || file.Length == 0) throw new UserFriendlyException(L["Chưa chọn file."]);
        if (file.Length > MaxFileSize) throw new UserFriendlyException(L["File vượt quá 10 MB."]);

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (extension is not (".xlsx" or ".xlsm"))
            throw new UserFriendlyException(L["Chỉ hỗ trợ file Excel (.xlsx)."]);
    }
}
