using Microsoft.Extensions.Options;
using Volo.Abp;
using Volo.Abp.Authorization.Permissions;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Identity;
using Volo.Abp.PermissionManagement;
using Volo.Abp.SimpleStateChecking;

namespace VBuilding.Permissions;

/// <summary>
/// ABP's permission service with one addition: every grant that actually changes hands is written
/// to the permission history. Replaces the original in the container, so the permission-management
/// endpoint the admin screens already call picks it up without a frontend change.
/// </summary>
[RemoteService(IsEnabled = false)]
[Dependency(ReplaceServices = true)]
[ExposeServices(typeof(IPermissionAppService), typeof(PermissionAppService))]
public class LoggedPermissionAppService : PermissionAppService
{
    private readonly PermissionChangeLogger _logger;
    private readonly IIdentityUserRepository _userRepository;

    public LoggedPermissionAppService(
        IPermissionManager permissionManager,
        IPermissionChecker permissionChecker,
        IPermissionDefinitionManager permissionDefinitionManager,
        IResourcePermissionManager resourcePermissionManager,
        IResourcePermissionGrantRepository resourcePermissionGrantRepository,
        IOptions<PermissionManagementOptions> options,
        ISimpleStateCheckerManager<PermissionDefinition> simpleStateCheckerManager,
        PermissionChangeLogger logger,
        IIdentityUserRepository userRepository)
        : base(permissionManager, permissionChecker, permissionDefinitionManager, resourcePermissionManager,
            resourcePermissionGrantRepository, options, simpleStateCheckerManager)
    {
        _logger = logger;
        _userRepository = userRepository;
    }

    public override async Task UpdateAsync(string providerName, string providerKey, UpdatePermissionsDto input)
    {
        // What this provider granted before, as opposed to what was effective through a role:
        // the history records what was written, which is what somebody is accountable for.
        var before = (await PermissionManager.GetAllAsync(providerName, providerKey))
            .Where(p => p.Providers.Any(x => x.Name == providerName && x.Key == providerKey))
            .Select(p => p.Name)
            .ToHashSet();

        await base.UpdateAsync(providerName, providerKey, input);

        var changes = input.Permissions
            .Where(p => before.Contains(p.Name) != p.IsGranted)
            .Select(p => (p.Name, p.IsGranted))
            .ToList();
        if (changes.Count == 0) return;

        var (kind, name) = await DescribeTargetAsync(providerName, providerKey);
        await _logger.LogPermissionsAsync(kind, providerKey, name, changes);
    }

    private async Task<(PermissionTargetKind Kind, string Name)> DescribeTargetAsync(string providerName, string providerKey)
    {
        if (providerName != UserPermissionValueProvider.ProviderName)
            return (PermissionTargetKind.Role, providerKey);

        var user = Guid.TryParse(providerKey, out var id) ? await _userRepository.FindAsync(id) : null;
        return (PermissionTargetKind.User, user?.Name.IsNullOrWhiteSpace() == false ? user.Name! : user?.UserName ?? providerKey);
    }
}
