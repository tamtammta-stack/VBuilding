using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using VBuilding.Permissions;
using Volo.Abp;
using Volo.Abp.Authorization.Permissions;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Identity;

namespace VBuilding.Identity;

/// <summary>
/// ABP's user service with role changes written to the permission history: giving somebody the
/// manager role is the widest grant there is, so it has to be as traceable as a single permission.
/// </summary>
[RemoteService(IsEnabled = false)]
[Dependency(ReplaceServices = true)]
[ExposeServices(typeof(IIdentityUserAppService), typeof(IdentityUserAppService))]
public class LoggedIdentityUserAppService : IdentityUserAppService
{
    private readonly PermissionChangeLogger _logger;

    public LoggedIdentityUserAppService(
        IdentityUserManager userManager,
        IIdentityUserRepository userRepository,
        IIdentityRoleRepository roleRepository,
        IOptions<IdentityOptions> identityOptions,
        IPermissionChecker permissionChecker,
        PermissionChangeLogger logger)
        : base(userManager, userRepository, roleRepository, identityOptions, permissionChecker)
    {
        _logger = logger;
    }

    public override async Task<IdentityUserDto> CreateAsync(IdentityUserCreateDto input)
    {
        var created = await base.CreateAsync(input);
        await _logger.LogRoleMembershipAsync(created.Id, DisplayNameOf(created), Array.Empty<string>(), input.RoleNames ?? Array.Empty<string>());
        return created;
    }

    public override async Task<IdentityUserDto> UpdateAsync(Guid id, IdentityUserUpdateDto input)
    {
        var before = input.RoleNames is null ? null : await CurrentRolesAsync(id);
        var updated = await base.UpdateAsync(id, input);
        if (before is not null) await _logger.LogRoleMembershipAsync(id, DisplayNameOf(updated), before, input.RoleNames!);
        return updated;
    }

    public override async Task UpdateRolesAsync(Guid id, IdentityUserUpdateRolesDto input)
    {
        var user = await UserManager.GetByIdAsync(id);
        var before = await UserManager.GetRolesAsync(user);

        await base.UpdateRolesAsync(id, input);
        await _logger.LogRoleMembershipAsync(id, DisplayNameOf(user), before, input.RoleNames);
    }

    private async Task<IList<string>> CurrentRolesAsync(Guid id) =>
        await UserManager.GetRolesAsync(await UserManager.GetByIdAsync(id));

    private static string DisplayNameOf(IdentityUserDto user) =>
        user.Name.IsNullOrWhiteSpace() ? user.UserName : user.Name;

    private static string DisplayNameOf(IdentityUser user) =>
        user.Name.IsNullOrWhiteSpace() ? user.UserName : user.Name!;
}
