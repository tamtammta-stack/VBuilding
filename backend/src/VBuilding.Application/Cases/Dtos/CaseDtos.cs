using System.ComponentModel.DataAnnotations;
using Volo.Abp.Application.Dtos;

namespace VBuilding.Cases.Dtos;

/// <summary>
/// One row of the case list. The three "Is..." flags are computed by the application layer after
/// the rows leave SQL, because the entity computes them from <see cref="DateTime.UtcNow"/> and no
/// database can translate that.
/// </summary>
public class CaseListDto : EntityDto<Guid>
{
    public string Code { get; set; } = default!;
    public CaseType CaseType { get; set; }
    public CaseStatus Status { get; set; }
    public CasePriority Priority { get; set; }

    public Guid IssueGroupId { get; set; }
    public string IssueGroupCode { get; set; } = default!;
    public string IssueGroupName { get; set; } = default!;
    public HandlingDepartment? Department { get; set; }

    public Guid BuildingId { get; set; }
    public string BuildingName { get; set; } = default!;
    public Guid? FloorId { get; set; }
    public string? FloorName { get; set; }
    public Guid? LocationApartmentId { get; set; }
    public string? LocationApartmentCode { get; set; }
    public string LocationText { get; set; } = default!;

    public string Content { get; set; } = default!;

    public Guid ReporterUserId { get; set; }

    /// <summary>Not identity, so never stripped: it says in what capacity the case was raised.</summary>
    public ReporterKind ReporterKind { get; set; }

    /// <summary>Stripped unless the caller may see the reporter, or is the reporter.</summary>
    public string? ReporterName { get; set; }
    public string? ReporterPhone { get; set; }
    public string? ReporterApartmentCode { get; set; }

    public Guid? AssigneeUserId { get; set; }
    public string? AssigneeName { get; set; }
    public DateTime? AssignedAt { get; set; }

    public DateTime ReportedAt { get; set; }
    public int SlaMinutes { get; set; }
    public DateTime SlaDueAt { get; set; }
    public DateTime? RespondedAt { get; set; }
    public DateTime? Eta { get; set; }
    public DateTime? NextUpdateAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public DateTime? ClosedAt { get; set; }

    public bool IsEmergency { get; set; }
    public bool IsEscalated { get; set; }
    public bool IsSlaBreached { get; set; }
    public bool IsEtaBreached { get; set; }
    public bool IsUpdateOverdue { get; set; }

    public CaseVerificationResult? VerificationResult { get; set; }
    public int AttachmentCount { get; set; }
}

public class CaseNoteDto : EntityDto<Guid>
{
    public Guid? AuthorUserId { get; set; }
    public string? AuthorName { get; set; }
    public bool IsInternal { get; set; }
    public string Content { get; set; } = default!;
    public DateTime CreationTime { get; set; }
}

public class CaseAttachmentDto : EntityDto<Guid>
{
    public AttachmentKind Kind { get; set; }
    public string FileName { get; set; } = default!;
    public string ContentType { get; set; } = default!;
    public long Size { get; set; }
    public DateTime CreationTime { get; set; }
}

public class CaseEtaChangeDto : EntityDto<Guid>
{
    public DateTime? PreviousEta { get; set; }
    public DateTime NewEta { get; set; }
    public string Reason { get; set; } = default!;
    public string? CurrentSituation { get; set; }

    /// <summary>Who moved the promised time. Audited on the entity, so no field records it.</summary>
    public Guid? CreatorId { get; set; }

    /// <summary>Stripped like every other author name the caller may not see.</summary>
    public string? AuthorName { get; set; }

    public DateTime CreationTime { get; set; }
}

public class CaseTimelineEntryDto : EntityDto<Guid>
{
    public CaseEventType EventType { get; set; }
    public DateTime At { get; set; }
    public Guid? ActorUserId { get; set; }
    public string? ActorName { get; set; }
    public CaseStatus? FromStatus { get; set; }
    public CaseStatus? ToStatus { get; set; }
    public string? Detail { get; set; }
    public bool IsPublic { get; set; }
}

/// <summary>
/// Everything the case screen shows. Internal notes and non-public timeline rows are removed
/// before the object leaves the server, so a client cannot reach them by inspecting the payload.
/// </summary>
public class CaseDetailDto : CaseListDto
{
    public string? Cause { get; set; }
    public string? HandlingMethod { get; set; }
    public string? FinalResult { get; set; }
    public string? EmergencyNote { get; set; }

    public List<CaseNoteDto> Notes { get; set; } = new();
    public List<CaseAttachmentDto> Attachments { get; set; } = new();
    public List<CaseEtaChangeDto> EtaChanges { get; set; } = new();
    public List<CaseTimelineEntryDto> Timeline { get; set; } = new();
}

public class GetCaseListInput : PagedAndSortedResultRequestDto
{
    public Guid? BuildingId { get; set; }
    public CaseType? CaseType { get; set; }
    public CaseStatus? Status { get; set; }
    public CasePriority? Priority { get; set; }
    public Guid? IssueGroupId { get; set; }
    public HandlingDepartment? Department { get; set; }
    public Guid? AssigneeUserId { get; set; }

    /// <summary>Only cases that missed their response commitment.</summary>
    public bool OnlyOverdue { get; set; }

    /// <summary>Only cases assigned to the caller.</summary>
    public bool OnlyMine { get; set; }

    /// <summary>
    /// Only cases the caller raised. A caller without Cases.ViewAll is narrowed to these anyway;
    /// this is for staff, who can read every case but still need a list of their own.
    /// </summary>
    public bool ReportedByMe { get; set; }

    /// <summary>Search by case number, content or location text.</summary>
    public string? Filter { get; set; }
}

/// <summary>
/// The coordination list plus the counters above it. The counters are computed over every open
/// case that matches the filter, not just the page, which is why they do not live in the rows.
/// </summary>
public class CaseBoardDto
{
    public int TotalCount { get; set; }
    public int OpenCount { get; set; }
    public int SlaBreachedCount { get; set; }
    public int EmergencyCount { get; set; }
    public int ResolvedTodayCount { get; set; }
    public List<CaseListDto> Items { get; set; } = new();
}

public class CreateCaseDto
{
    [Required] public Guid BuildingId { get; set; }
    [Required] public Guid IssueGroupId { get; set; }

    [Required, StringLength(VBuildingConsts.MaxLengths.Address)]
    public string LocationText { get; set; } = default!;

    [Required, StringLength(VBuildingConsts.Cases.MaxTextLength)]
    public string Content { get; set; } = default!;

    public Guid? FloorId { get; set; }

    /// <summary>Where the problem is, which need not be the reporter's own apartment.</summary>
    public Guid? LocationApartmentId { get; set; }

    public ReporterKind ReporterKind { get; set; } = ReporterKind.Resident;
}

public class ChangeCaseStatusDto
{
    [Required] public CaseStatus Status { get; set; }
}

public class AssignCaseDto
{
    [Required] public Guid UserId { get; set; }
    [Required] public HandlingDepartment Department { get; set; }
}

public class SetCasePriorityDto
{
    [Required] public CasePriority Priority { get; set; }
}

public class RecordCaseVerificationDto
{
    [Required] public CaseVerificationResult Result { get; set; }

    [StringLength(VBuildingConsts.Cases.MaxTextLength)]
    public string? Cause { get; set; }
}

public class SetEtaDto
{
    [Required] public DateTime Eta { get; set; }

    [Required, StringLength(VBuildingConsts.Cases.MaxTextLength)]
    public string Reason { get; set; } = default!;

    [StringLength(VBuildingConsts.Cases.MaxTextLength)]
    public string? CurrentSituation { get; set; }
}

public class ScheduleNextUpdateDto
{
    [Required] public DateTime At { get; set; }
}

public class AddCaseNoteDto
{
    [Required, StringLength(VBuildingConsts.Cases.MaxTextLength)]
    public string Content { get; set; } = default!;

    public bool IsInternal { get; set; }
}

public class ResolveCaseDto
{
    [Required, StringLength(VBuildingConsts.Cases.MaxTextLength)]
    public string HandlingMethod { get; set; } = default!;

    [StringLength(VBuildingConsts.Cases.MaxTextLength)]
    public string? FinalResult { get; set; }
}

public class CloseCaseDto
{
    [Required, StringLength(VBuildingConsts.Cases.MaxTextLength)]
    public string FinalResult { get; set; } = default!;
}

public class EscalateCaseDto
{
    [StringLength(VBuildingConsts.Cases.MaxTextLength)]
    public string? Reason { get; set; }
}

public class DeclareEmergencyDto
{
    [StringLength(VBuildingConsts.Cases.MaxTextLength)]
    public string? Note { get; set; }
}

/// <summary>
/// One uploaded file on its way in. Carries a <see cref="Stream"/>, so the app service that takes
/// it is not exposed over HTTP; CaseAttachmentController reads the multipart body and fills it in.
/// </summary>
public class UploadCaseAttachmentDto
{
    public AttachmentKind Kind { get; set; } = AttachmentKind.Report;
    public string FileName { get; set; } = default!;
    public string ContentType { get; set; } = default!;
    public long Size { get; set; }
    public Stream Content { get; set; } = default!;
}

/// <summary>An attachment on its way out, ready to be streamed as a file download.</summary>
public class CaseAttachmentContentDto
{
    public string FileName { get; set; } = default!;
    public string ContentType { get; set; } = default!;
    public byte[] Content { get; set; } = Array.Empty<byte>();
}
