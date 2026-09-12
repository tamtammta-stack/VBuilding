using Volo.Abp;
using Volo.Abp.Domain.Entities;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Cases;

/// <summary>
/// Ghi chú công khai / nội bộ. The same entity carries both, distinguished by
/// <see cref="IsInternal"/>, so a note can never be shown to the wrong audience by accident:
/// the read side filters on one flag rather than merging two collections.
/// </summary>
public class CaseNote : CreationAuditedEntity<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid CaseId { get; private set; }
    public Guid? AuthorUserId { get; private set; }

    /// <summary>True for management-only notes; residents never receive these.</summary>
    public bool IsInternal { get; private set; }

    public string Content { get; private set; }

    private CaseNote()
    {
    }

    public CaseNote(Guid id, Guid caseId, Guid? authorUserId, string content, bool isInternal) : base(id)
    {
        CaseId = caseId;
        AuthorUserId = authorUserId;
        IsInternal = isInternal;
        Content = Check.NotNullOrWhiteSpace(content, nameof(content), VBuildingConsts.Cases.MaxTextLength).Trim();
    }
}

/// <summary>
/// A file attached to a case. Only the metadata lives in the database; the bytes go to ABP's
/// blob store under <see cref="BlobName"/>, which keeps the row small enough to page over.
/// </summary>
public class CaseAttachment : CreationAuditedEntity<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid CaseId { get; private set; }

    public AttachmentKind Kind { get; private set; }

    /// <summary>Name the uploader saw, kept for the download header.</summary>
    public string FileName { get; private set; }

    public string ContentType { get; private set; }
    public long Size { get; private set; }

    /// <summary>Opaque key in the blob container; never shown to a client.</summary>
    public string BlobName { get; private set; }

    private CaseAttachment()
    {
    }

    public CaseAttachment(Guid id, Guid caseId, AttachmentKind kind, string fileName,
        string contentType, long size, string blobName) : base(id)
    {
        CaseId = caseId;
        Kind = kind;
        FileName = Check.NotNullOrWhiteSpace(fileName, nameof(fileName), VBuildingConsts.MaxLengths.Name).Trim();
        ContentType = Check.NotNullOrWhiteSpace(contentType, nameof(contentType), VBuildingConsts.MaxLengths.Code);
        Size = size;
        BlobName = Check.NotNullOrWhiteSpace(blobName, nameof(blobName), VBuildingConsts.MaxLengths.Name);
    }
}

/// <summary>
/// One revision of the estimated completion time.
///
/// The specification allows the ETA to move as often as reality demands, but requires the old
/// value, the new value and the reason to survive — the history is what later tells management
/// how reliable a contractor's estimates are. Nothing here is mutable and nothing deletes it.
/// </summary>
public class CaseEtaChange : CreationAuditedEntity<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid CaseId { get; private set; }

    /// <summary>Null on the first estimate, when there was nothing to replace.</summary>
    public DateTime? PreviousEta { get; private set; }

    public DateTime NewEta { get; private set; }

    /// <summary>Why it moved. Mandatory — an unexplained slip is what this table exists to prevent.</summary>
    public string Reason { get; private set; }

    /// <summary>Tình trạng hiện tại at the moment of the change.</summary>
    public string? CurrentSituation { get; private set; }

    private CaseEtaChange()
    {
    }

    public CaseEtaChange(Guid id, Guid caseId, DateTime? previousEta, DateTime newEta,
        string reason, string? currentSituation) : base(id)
    {
        CaseId = caseId;
        PreviousEta = previousEta;
        NewEta = newEta;
        Reason = Check.NotNullOrWhiteSpace(reason, nameof(reason), VBuildingConsts.Cases.MaxTextLength).Trim();
        CurrentSituation = currentSituation?.Trim().Truncate(VBuildingConsts.Cases.MaxTextLength);
    }
}

/// <summary>
/// One row of the case history: who did what, when, and what the value was before and after.
///
/// This is the audit trail the specification makes mandatory, which is why the type exposes no
/// setters and the aggregate offers no way to remove an entry. <see cref="IsPublic"/> decides
/// whether the row appears in the resident's timeline or only in the management view.
/// </summary>
public class CaseTimelineEntry : Entity<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid CaseId { get; private set; }

    public CaseEventType EventType { get; private set; }
    public DateTime At { get; private set; }
    public Guid? ActorUserId { get; private set; }

    public CaseStatus? FromStatus { get; private set; }
    public CaseStatus? ToStatus { get; private set; }

    /// <summary>Free text describing the change, already localised by the caller when needed.</summary>
    public string? Detail { get; private set; }

    public bool IsPublic { get; private set; }

    private CaseTimelineEntry()
    {
    }

    public CaseTimelineEntry(Guid id, Guid caseId, CaseEventType eventType, DateTime at,
        Guid? actorUserId, bool isPublic, string? detail = null,
        CaseStatus? fromStatus = null, CaseStatus? toStatus = null) : base(id)
    {
        CaseId = caseId;
        EventType = eventType;
        At = at;
        ActorUserId = actorUserId;
        IsPublic = isPublic;
        Detail = detail?.Trim().Truncate(VBuildingConsts.Cases.MaxTextLength);
        FromStatus = fromStatus;
        ToStatus = toStatus;
    }
}
