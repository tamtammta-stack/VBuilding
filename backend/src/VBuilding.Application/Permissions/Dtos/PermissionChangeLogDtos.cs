using Volo.Abp.Application.Dtos;

namespace VBuilding.Permissions.Dtos;

public class PermissionChangeLogDto : EntityDto<Guid>
{
    public DateTime ChangedAt { get; set; }
    public Guid? ChangedByUserId { get; set; }
    public string? ChangedByName { get; set; }

    public PermissionTargetKind TargetKind { get; set; }
    public string TargetKey { get; set; } = default!;
    public string TargetName { get; set; } = default!;

    public PermissionChangeKind ChangeKind { get; set; }
    public string ItemName { get; set; } = default!;

    /// <summary>The permission's display name in the caller's language; the role name for a membership change.</summary>
    public string ItemDisplayName { get; set; } = default!;

    public bool IsGranted { get; set; }
}

public class GetPermissionChangeLogInput : PagedAndSortedResultRequestDto
{
    public PermissionTargetKind? TargetKind { get; set; }

    /// <summary>Only the history of one role or user, keyed the way the permission store keys it.</summary>
    public string? TargetKey { get; set; }

    /// <summary>Search by target name, item name or the name of whoever made the change.</summary>
    public string? Filter { get; set; }
}
