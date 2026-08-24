using Volo.Abp;
using Volo.Abp.Domain.Entities;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Maintenance;

public enum MaintenanceCategory
{
    Electricity = 0,
    Water = 1,
    Elevator = 2,
    AirConditioning = 3,
    Cleaning = 4,
    Security = 5,
    FireSafety = 6,
    Other = 9
}

public enum MaintenancePriority
{
    Low = 0,
    Normal = 1,
    High = 2,

    /// <summary>Safety related; must be looked at immediately.</summary>
    Urgent = 3
}

public enum MaintenanceStatus
{
    /// <summary>Reported, nobody assigned yet.</summary>
    New = 0,
    Assigned = 1,
    InProgress = 2,
    Completed = 3,
    Rejected = 8,
    Closed = 9
}

/// <summary>
/// A repair or service ticket raised by a resident or by staff.
/// The due date is derived from the priority, which is what the SLA report is built on.
/// </summary>
public class MaintenanceRequest : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid BuildingId { get; private set; }
    public Guid? FloorId { get; set; }
    public Guid? ApartmentId { get; set; }

    /// <summary>Resident who reported it, when the ticket came from the resident app.</summary>
    public Guid? ReportedByResidentId { get; set; }

    public string Code { get; private set; }
    public string Title { get; private set; }
    public string? Description { get; set; }

    public MaintenanceCategory Category { get; set; } = MaintenanceCategory.Other;
    public MaintenancePriority Priority { get; private set; } = MaintenancePriority.Normal;
    public MaintenanceStatus Status { get; private set; } = MaintenanceStatus.New;

    /// <summary>Technician the ticket is assigned to (an IdentityUser id).</summary>
    public Guid? AssignedToUserId { get; private set; }
    public DateTime? AssignedAt { get; private set; }

    /// <summary>Deadline implied by the priority; used to spot breaches.</summary>
    public DateTime DueDate { get; private set; }
    public DateTime? CompletedAt { get; private set; }
    public string? Resolution { get; set; }

    public bool IsOverdue => Status is not (MaintenanceStatus.Completed or MaintenanceStatus.Closed
        or MaintenanceStatus.Rejected) && DateTime.UtcNow > DueDate;

    public ICollection<MaintenanceComment> Comments { get; private set; } = new List<MaintenanceComment>();

    private MaintenanceRequest()
    {
    }

    public MaintenanceRequest(Guid id, Guid? tenantId, Guid buildingId, string code, string title,
        MaintenanceCategory category, MaintenancePriority priority, DateTime? createdAt = null) : base(id)
    {
        TenantId = tenantId;
        BuildingId = buildingId;
        Category = category;
        Code = Check.NotNullOrWhiteSpace(code, nameof(code), VBuildingConsts.MaxLengths.Code);
        SetTitle(title);
        SetPriority(priority, createdAt ?? DateTime.UtcNow);
    }

    public MaintenanceRequest SetTitle(string title)
    {
        Title = Check.NotNullOrWhiteSpace(title, nameof(title), VBuildingConsts.MaxLengths.Name).Trim();
        return this;
    }

    /// <summary>Changing the priority also moves the deadline, since the SLA depends on it.</summary>
    public MaintenanceRequest SetPriority(MaintenancePriority priority, DateTime? from = null)
    {
        Priority = priority;
        DueDate = (from ?? CreationTime).AddHours(SlaHours(priority));
        return this;
    }

    public MaintenanceRequest AssignTo(Guid userId)
    {
        if (Status is MaintenanceStatus.Completed or MaintenanceStatus.Closed)
            throw new BusinessException(VBuildingDomainErrorCodes.MaintenanceAlreadyClosed);

        AssignedToUserId = userId;
        AssignedAt = DateTime.UtcNow;
        if (Status == MaintenanceStatus.New) Status = MaintenanceStatus.Assigned;
        return this;
    }

    public MaintenanceRequest ChangeStatus(MaintenanceStatus status, string? resolution = null)
    {
        if (status == MaintenanceStatus.InProgress && AssignedToUserId is null)
            throw new BusinessException(VBuildingDomainErrorCodes.MaintenanceNotAssigned);

        Status = status;

        if (status is MaintenanceStatus.Completed or MaintenanceStatus.Rejected)
        {
            CompletedAt = DateTime.UtcNow;
            Resolution = resolution ?? Resolution;
        }

        if (status is MaintenanceStatus.New or MaintenanceStatus.Assigned or MaintenanceStatus.InProgress)
            CompletedAt = null;

        return this;
    }

    public MaintenanceComment AddComment(Guid id, Guid? authorUserId, string content)
    {
        var comment = new MaintenanceComment(id, Id, authorUserId, content) { TenantId = TenantId };
        Comments.Add(comment);
        return comment;
    }

    /// <summary>Response time promised for each priority level.</summary>
    public static int SlaHours(MaintenancePriority priority) => priority switch
    {
        MaintenancePriority.Urgent => 4,
        MaintenancePriority.High => 24,
        MaintenancePriority.Normal => 72,
        _ => 168
    };
}

/// <summary>A note on the ticket: progress update, question, or the closing remark.</summary>
public class MaintenanceComment : CreationAuditedEntity<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid RequestId { get; private set; }
    public Guid? AuthorUserId { get; private set; }
    public string Content { get; private set; }

    private MaintenanceComment()
    {
    }

    public MaintenanceComment(Guid id, Guid requestId, Guid? authorUserId, string content) : base(id)
    {
        RequestId = requestId;
        AuthorUserId = authorUserId;
        Content = Check.NotNullOrWhiteSpace(content, nameof(content), 2000).Trim();
    }
}
