using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Guids;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Permissions;

/// <summary>
/// Writes the permission history. Called by the two app services that replace ABP's own after
/// they have applied a change, so a line is only written for something that really happened.
/// </summary>
public class PermissionChangeLogger : ITransientDependency
{
    private readonly IRepository<PermissionChangeLog, Guid> _repository;
    private readonly IGuidGenerator _guidGenerator;
    private readonly ICurrentTenant _currentTenant;

    public PermissionChangeLogger(
        IRepository<PermissionChangeLog, Guid> repository,
        IGuidGenerator guidGenerator,
        ICurrentTenant currentTenant)
    {
        _repository = repository;
        _guidGenerator = guidGenerator;
        _currentTenant = currentTenant;
    }

    public Task LogPermissionsAsync(PermissionTargetKind targetKind, string targetKey, string targetName,
        IEnumerable<(string Name, bool IsGranted)> changes) =>
        WriteAsync(changes.Select(change => new PermissionChangeLog(
            _guidGenerator.Create(), _currentTenant.Id, targetKind, targetKey, targetName,
            PermissionChangeKind.Permission, change.Name, change.IsGranted)));

    /// <summary>Role names in <paramref name="before"/> but not <paramref name="after"/> are revoked, the reverse granted.</summary>
    public Task LogRoleMembershipAsync(Guid userId, string userName,
        IEnumerable<string> before, IEnumerable<string> after)
    {
        var old = before.ToHashSet(StringComparer.OrdinalIgnoreCase);
        var now = after.ToHashSet(StringComparer.OrdinalIgnoreCase);

        var changes = now.Where(role => !old.Contains(role)).Select(role => (role, true))
            .Concat(old.Where(role => !now.Contains(role)).Select(role => (role, false)));

        return WriteAsync(changes.Select(change => new PermissionChangeLog(
            _guidGenerator.Create(), _currentTenant.Id, PermissionTargetKind.User, userId.ToString(), userName,
            PermissionChangeKind.RoleMembership, change.Item1, change.Item2)));
    }

    private async Task WriteAsync(IEnumerable<PermissionChangeLog> lines)
    {
        var list = lines.ToList();
        if (list.Count > 0) await _repository.InsertManyAsync(list, autoSave: true);
    }
}
