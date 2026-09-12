using Microsoft.AspNetCore.Authorization;
using VBuilding.Cases.Dtos;
using VBuilding.Features;
using VBuilding.Permissions;
using Volo.Abp;
using Volo.Abp.Authorization;
using Volo.Abp.BlobStoring;
using Volo.Abp.Domain.Entities;
using Volo.Abp.Domain.Repositories;

namespace VBuilding.Cases;

/// <summary>
/// The photos and videos attached to a case. Not exposed over HTTP directly, because the upload
/// takes a <see cref="Stream"/> and ABP's conventional controllers cannot express a multipart body;
/// CaseAttachmentController in the host layer reads the request and calls in here, exactly as
/// ImportController does for spreadsheets.
/// </summary>
[RemoteService(false)]
[Authorize(VBuildingPermissions.Cases.Default)]
public class CaseAttachmentAppService : VBuildingAppService
{
    /// <summary>
    /// What a phone camera actually produces, and nothing else. An allow-list rather than a
    /// block-list: a case file is evidence, not a place to park arbitrary documents.
    /// </summary>
    private static readonly string[] AllowedContentTypes =
    {
        "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "image/gif",
        "video/mp4", "video/quicktime", "video/webm", "video/3gpp"
    };

    /// <summary>Longest file extension kept in the blob key; enough for "quicktime"-style ones.</summary>
    private const int MaxExtensionLength = 10;

    /// <summary>
    /// What "unlimited" is allowed to mean for these two. A plan may promise no ceiling, but a
    /// number still has to reach the size comparison below, and a request has to end eventually.
    /// </summary>
    private const int UnlimitedMegabytes = 1024;

    private const int UnlimitedAttachmentsPerCase = 1000;

    private readonly IRepository<Case, Guid> _caseRepository;
    private readonly IRepository<CaseAttachment, Guid> _attachmentRepository;
    private readonly IBlobContainer<CaseAttachmentContainer> _blobContainer;
    private readonly CaseQueryBuilder _queryBuilder;
    private readonly PlanLimitChecker _planLimits;

    public CaseAttachmentAppService(
        IRepository<Case, Guid> caseRepository,
        IRepository<CaseAttachment, Guid> attachmentRepository,
        IBlobContainer<CaseAttachmentContainer> blobContainer,
        CaseQueryBuilder queryBuilder,
        PlanLimitChecker planLimits)
    {
        _caseRepository = caseRepository;
        _attachmentRepository = attachmentRepository;
        _blobContainer = blobContainer;
        _queryBuilder = queryBuilder;
        _planLimits = planLimits;
    }

    public async Task<CaseAttachmentDto> UploadAsync(Guid caseId, UploadCaseAttachmentDto input)
    {
        // Evidence of the handling is management's, evidence of the problem is the reporter's.
        await AuthorizationService.CheckAsync(input.Kind == AttachmentKind.Handling
            ? VBuildingPermissions.Cases.Process
            : VBuildingPermissions.Cases.Create);

        var subject = await LoadAsync(caseId);
        await ValidateAsync(caseId, input);

        var attachmentId = GuidGenerator.Create();
        var blobName = BuildBlobName(caseId, attachmentId, input.FileName);
        await _blobContainer.SaveAsync(blobName, input.Content, overrideExisting: true);

        var attachment = subject.AddAttachment(attachmentId, input.Kind,
            input.FileName.Truncate(VBuildingConsts.MaxLengths.Name)!, input.ContentType,
            input.Size, blobName, CurrentUser.Id);

        await _caseRepository.UpdateAsync(subject, autoSave: true);
        return CaseDtoMapper.ToDto(attachment);
    }

    /// <summary>Metadata plus bytes, ready for the controller to stream back as a file.</summary>
    public async Task<CaseAttachmentContentDto> GetContentAsync(Guid caseId, Guid attachmentId)
    {
        // Reuses the read scope of the case itself, so an attachment can never be a way around it.
        await LoadAsync(caseId);

        var attachment = await _attachmentRepository.FirstOrDefaultAsync(
                             a => a.Id == attachmentId && a.CaseId == caseId)
                         ?? throw new EntityNotFoundException(typeof(CaseAttachment), attachmentId);

        return new CaseAttachmentContentDto
        {
            FileName = attachment.FileName,
            ContentType = attachment.ContentType,
            Content = await _blobContainer.GetAllBytesAsync(attachment.BlobName)
        };
    }

    // ---------------- helpers ----------------

    /// <summary>
    /// Storage is what the tiers are actually priced on, so both ceilings come from the plan.
    /// The old constants stay as the fallback, which is what the host and a misconfigured
    /// workspace get.
    /// </summary>
    private async Task ValidateAsync(Guid caseId, UploadCaseAttachmentDto input)
    {
        var maxMegabytes = await _planLimits.GetValueAsync(
            VBuildingFeatures.Attachments.MaxFileMegabytes,
            VBuildingConsts.Cases.MaxAttachmentMegabytes,
            UnlimitedMegabytes);

        if (input.Size <= 0 || input.Size > (long)maxMegabytes * 1024 * 1024)
            throw new BusinessException(VBuildingDomainErrorCodes.AttachmentTooLarge)
                .WithData("Max", maxMegabytes);

        if (!AllowedContentTypes.Contains(input.ContentType.ToLowerInvariant()))
            throw new BusinessException(VBuildingDomainErrorCodes.UnsupportedAttachmentType)
                .WithData("ContentType", input.ContentType);

        var maxPerCase = await _planLimits.GetValueAsync(
            VBuildingFeatures.Attachments.MaxPerCase,
            VBuildingConsts.Cases.MaxAttachments,
            UnlimitedAttachmentsPerCase);

        var used = await _attachmentRepository.CountAsync(a => a.CaseId == caseId);
        if (used >= maxPerCase)
            throw new BusinessException(VBuildingDomainErrorCodes.TooManyAttachments)
                .WithData("Max", maxPerCase);
    }

    private async Task<Case> LoadAsync(Guid caseId)
    {
        var scoped = await _queryBuilder.ScopeToCallerAsync(await _caseRepository.GetQueryableAsync());

        return await AsyncExecuter.FirstOrDefaultAsync(scoped.Where(c => c.Id == caseId))
               ?? throw new EntityNotFoundException(typeof(Case), caseId);
    }

    /// <summary>
    /// Key inside the container. The original file name is never part of it: it is user input and
    /// would let a caller choose a path. The extension is kept only so the file opens on download.
    /// </summary>
    private static string BuildBlobName(Guid caseId, Guid attachmentId, string fileName)
    {
        var extension = new string(Path.GetExtension(fileName)
            .Where(char.IsLetterOrDigit)
            .Take(MaxExtensionLength)
            .ToArray())
            .ToLowerInvariant();

        return extension.Length == 0
            ? $"{caseId:N}/{attachmentId:N}"
            : $"{caseId:N}/{attachmentId:N}.{extension}";
    }
}
