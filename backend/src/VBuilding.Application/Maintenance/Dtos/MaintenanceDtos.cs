using System.ComponentModel.DataAnnotations;
using VBuilding.Maintenance;
using Volo.Abp.Application.Dtos;

namespace VBuilding.Maintenance.Dtos;

public class MaintenanceRequestDto : EntityDto<Guid>
{
    public string Code { get; set; } = default!;
    public Guid BuildingId { get; set; }
    public string BuildingName { get; set; } = default!;
    public Guid? FloorId { get; set; }
    public string? FloorName { get; set; }
    public int? FloorLevel { get; set; }
    public Guid? ApartmentId { get; set; }
    public string? ApartmentCode { get; set; }

    public string Title { get; set; } = default!;
    public string? Description { get; set; }
    public MaintenanceCategory Category { get; set; }
    public MaintenancePriority Priority { get; set; }
    public MaintenanceStatus Status { get; set; }

    public Guid? AssignedToUserId { get; set; }
    public string? AssignedToUserName { get; set; }

    public DateTime CreationTime { get; set; }
    public DateTime DueDate { get; set; }
    public DateTime? CompletedAt { get; set; }
    public bool IsOverdue { get; set; }
    public string? Resolution { get; set; }
}

public class MaintenanceCommentDto : EntityDto<Guid>
{
    public Guid? AuthorUserId { get; set; }
    public string? AuthorUserName { get; set; }
    public string Content { get; set; } = default!;
    public DateTime CreationTime { get; set; }
}

public class MaintenanceRequestDetailDto : MaintenanceRequestDto
{
    public List<MaintenanceCommentDto> Comments { get; set; } = new();
}

public class CreateMaintenanceRequestDto
{
    [Required] public Guid BuildingId { get; set; }
    public Guid? ApartmentId { get; set; }
    public Guid? FloorId { get; set; }

    [Required, StringLength(VBuildingConsts.MaxLengths.Name)]
    public string Title { get; set; } = default!;

    [StringLength(2000)] public string? Description { get; set; }
    public MaintenanceCategory Category { get; set; } = MaintenanceCategory.Other;
    public MaintenancePriority Priority { get; set; } = MaintenancePriority.Normal;
}

public class UpdateMaintenanceRequestDto
{
    [Required, StringLength(VBuildingConsts.MaxLengths.Name)]
    public string Title { get; set; } = default!;

    [StringLength(2000)] public string? Description { get; set; }
    public MaintenanceCategory Category { get; set; }
    public MaintenancePriority Priority { get; set; }
    public Guid? ApartmentId { get; set; }
    public Guid? FloorId { get; set; }
}

public class GetMaintenanceListDto : PagedAndSortedResultRequestDto
{
    public Guid? BuildingId { get; set; }
    public Guid? FloorId { get; set; }
    public Guid? ApartmentId { get; set; }
    public MaintenanceStatus? Status { get; set; }
    public MaintenancePriority? Priority { get; set; }
    public MaintenanceCategory? Category { get; set; }
    public Guid? AssignedToUserId { get; set; }

    /// <summary>Search by code, title or apartment code.</summary>
    public string? Filter { get; set; }
}

public class AssignMaintenanceDto
{
    [Required] public Guid UserId { get; set; }
}

public class ChangeMaintenanceStatusDto
{
    [Required] public MaintenanceStatus Status { get; set; }
    [StringLength(2000)] public string? Resolution { get; set; }
}

public class AddMaintenanceCommentDto
{
    [Required, StringLength(2000)] public string Content { get; set; } = default!;
}

/// <summary>Stat cards on the maintenance screen.</summary>
public class MaintenanceSummaryDto
{
    public int TotalCount { get; set; }
    public int InProgressCount { get; set; }
    public int CompletedCount { get; set; }
    public int OverdueCount { get; set; }
}

/// <summary>Requests of one floor, used by the grouped list view.</summary>
public class MaintenanceFloorGroupDto
{
    public Guid? FloorId { get; set; }
    public string FloorName { get; set; } = default!;
    public int Level { get; set; }
    public int HighCount { get; set; }
    public int NormalCount { get; set; }
    public int LowCount { get; set; }
    public List<MaintenanceRequestDto> Requests { get; set; } = new();
}
