using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Permissions;

/// <summary>Who a permission change was made to.</summary>
public enum PermissionTargetKind
{
    Role = 0,
    User = 1
}

/// <summary>What was changed: a single permission, or a user's membership of a role.</summary>
public enum PermissionChangeKind
{
    Permission = 0,
    RoleMembership = 1
}

/// <summary>
/// One line of the permission history: who changed what for whom, and when. Append-only, like
/// the case timeline, because its whole purpose is to settle later who gave somebody a right.
/// The actor and the moment come from the creation audit; nothing here is ever updated.
/// </summary>
public class PermissionChangeLog : CreationAuditedEntity<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }

    public PermissionTargetKind TargetKind { get; private set; }

    /// <summary>The role name, or the user id as text, exactly as the permission store keys it.</summary>
    public string TargetKey { get; private set; }

    /// <summary>Name to show, captured now because the user may be renamed or deleted later.</summary>
    public string TargetName { get; private set; }

    public PermissionChangeKind ChangeKind { get; private set; }

    /// <summary>The permission name, or the role name for a membership change.</summary>
    public string ItemName { get; private set; }

    public bool IsGranted { get; private set; }

    private PermissionChangeLog()
    {
    }

    public PermissionChangeLog(Guid id, Guid? tenantId, PermissionTargetKind targetKind, string targetKey,
        string targetName, PermissionChangeKind changeKind, string itemName, bool isGranted) : base(id)
    {
        TenantId = tenantId;
        TargetKind = targetKind;
        TargetKey = Check.NotNullOrWhiteSpace(targetKey, nameof(targetKey), VBuildingConsts.MaxLengths.Name);
        TargetName = Check.NotNullOrWhiteSpace(targetName, nameof(targetName), VBuildingConsts.MaxLengths.Name);
        ChangeKind = changeKind;
        ItemName = Check.NotNullOrWhiteSpace(itemName, nameof(itemName), VBuildingConsts.MaxLengths.Name);
        IsGranted = isGranted;
    }
}
