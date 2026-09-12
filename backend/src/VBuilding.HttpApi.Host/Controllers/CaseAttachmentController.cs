using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VBuilding.Cases;
using VBuilding.Cases.Dtos;
using VBuilding.Permissions;
using Volo.Abp;
using Volo.Abp.AspNetCore.Mvc;

namespace VBuilding.Controllers;

/// <summary>
/// Upload and download of the photos and videos attached to a case. Hand-written for the same
/// reason ImportController is: ABP's conventional controllers cannot express an IFormFile body,
/// nor a response that is a file rather than JSON.
/// </summary>
[RemoteService]
[Authorize(VBuildingPermissions.Cases.Default)]
[Route("api/cases")]
public class CaseAttachmentController : AbpControllerBase
{
    /// <summary>
    /// Transport limit only, and deliberately the hard ceiling rather than the per-plan value:
    /// [RequestSizeLimit] takes a compile-time constant and so cannot ask the caller's plan, and a
    /// smaller number here would reject the top tier's 100 MB upload before CaseAttachmentAppService
    /// — which does know the plan, and is the real gate — ever saw it.
    /// </summary>
    private const long MaxFileSize =
        (long)VBuildingConsts.Cases.MaxAttachmentMegabytesHardCeiling * 1024 * 1024;

    private readonly CaseAttachmentAppService _attachmentAppService;

    public CaseAttachmentController(CaseAttachmentAppService attachmentAppService)
    {
        _attachmentAppService = attachmentAppService;
        LocalizationResource = typeof(Localization.VBuildingResource);
    }

    [HttpPost("{caseId}/attachments")]
    [RequestSizeLimit(MaxFileSize)]
    public async Task<CaseAttachmentDto> UploadAsync(Guid caseId, IFormFile file,
        [FromQuery] AttachmentKind kind = AttachmentKind.Report)
    {
        if (file is null || file.Length == 0) throw new UserFriendlyException(L["FileNotSelected"]);

        await using var stream = file.OpenReadStream();

        return await _attachmentAppService.UploadAsync(caseId, new UploadCaseAttachmentDto
        {
            Kind = kind,
            FileName = file.FileName,
            ContentType = file.ContentType,
            Size = file.Length,
            Content = stream
        });
    }

    [HttpGet("{caseId}/attachments/{attachmentId}")]
    public async Task<IActionResult> DownloadAsync(Guid caseId, Guid attachmentId)
    {
        var attachment = await _attachmentAppService.GetContentAsync(caseId, attachmentId);
        return File(attachment.Content, attachment.ContentType, attachment.FileName);
    }
}
