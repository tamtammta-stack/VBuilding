using System.Security.Claims;
using VBuilding.Controllers;
using VBuilding.Features;
using Volo.Abp.Authorization.Permissions;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Features;
using Volo.Abp.Identity;
using Volo.Abp.MultiTenancy;
using Volo.Abp.Security.Claims;
using Volo.Abp.Validation.StringValues;

namespace VBuilding.Auth;

/// <summary>
/// Builds the profile clients use to draw their menus. This is deliberately not controller code:
/// enumerating the granted permissions needs a ClaimsPrincipal identical to the one the access
/// token produces, and that reconstruction belongs next to the token service.
/// </summary>
public class CurrentUserProfileFactory : ITransientDependency
{
    /// <summary>Must match the scheme the API authenticates with, or the claims would be ignored.</summary>
    private const string AuthenticationType = "Bearer";

    /// <summary>Only this project's own features are published; the ABP modules define their own.</summary>
    private const string FeaturePrefix = VBuildingFeatures.GroupName + ".";

    /// <summary>How a toggle reads for a host caller. See <see cref="GetFeaturesAsync"/>.</summary>
    private const string EnabledValue = "true";

    private readonly IdentityUserManager _userManager;
    private readonly IPermissionDefinitionManager _permissionDefinitionManager;
    private readonly IPermissionChecker _permissionChecker;
    private readonly IFeatureDefinitionManager _featureDefinitionManager;
    private readonly IFeatureChecker _featureChecker;
    private readonly ICurrentTenant _currentTenant;

    public CurrentUserProfileFactory(
        IdentityUserManager userManager,
        IPermissionDefinitionManager permissionDefinitionManager,
        IPermissionChecker permissionChecker,
        IFeatureDefinitionManager featureDefinitionManager,
        IFeatureChecker featureChecker,
        ICurrentTenant currentTenant)
    {
        _userManager = userManager;
        _permissionDefinitionManager = permissionDefinitionManager;
        _permissionChecker = permissionChecker;
        _featureDefinitionManager = featureDefinitionManager;
        _featureChecker = featureChecker;
        _currentTenant = currentTenant;
    }

    public async Task<CurrentUserProfile> CreateAsync(IdentityUser user)
    {
        var roles = await _userManager.GetRolesAsync(user);
        var granted = await GetGrantedPermissionsAsync(user, roles);

        return new CurrentUserProfile
        {
            Id = user.Id,
            TenantId = user.TenantId,
            UserName = user.UserName,
            Name = user.Name,
            Email = user.Email,
            ShouldChangePassword = user.ShouldChangePasswordOnNextLogin,
            Roles = roles.ToList(),
            GrantedPermissions = granted,
            Features = await GetFeaturesAsync()
        };
    }

    // ---------------- helpers ----------------

    /// <summary>
    /// The plan values the client hides menu entries by.
    ///
    /// A host caller gets the permissive answer, matching PlanLimitChecker: an administrator
    /// working outside any workspace is not a customer, and reading the defined defaults there
    /// would report Reports as switched off — the free tier's answer to a question the host was
    /// never asked, which would empty the admin menu on first sign-in.
    /// </summary>
    private async Task<Dictionary<string, string>> GetFeaturesAsync()
    {
        var isHost = _currentTenant.Id is null;
        var values = new Dictionary<string, string>();

        foreach (var definition in await _featureDefinitionManager.GetAllAsync())
        {
            if (!definition.Name.StartsWith(FeaturePrefix, StringComparison.Ordinal)) continue;

            var value = isHost
                ? PermissiveValueOf(definition)
                : await _featureChecker.GetOrNullAsync(definition.Name);

            if (value is not null) values[definition.Name] = value;
        }

        return values;
    }

    /// <summary>Toggles read as on, numeric ceilings as "no ceiling".</summary>
    private static string PermissiveValueOf(FeatureDefinition definition) =>
        definition.ValueType is ToggleStringValueType ? EnabledValue : VBuildingFeatures.Unlimited;

    private async Task<List<string>> GetGrantedPermissionsAsync(IdentityUser user, IList<string> roles)
    {
        // IPermissionChecker works on a ClaimsPrincipal, so build one carrying exactly the same
        // claims as the access token, otherwise the result would not match real API calls.
        var principal = BuildPrincipal(user, roles);

        var granted = new List<string>();
        foreach (var definition in await _permissionDefinitionManager.GetPermissionsAsync())
        {
            if (await _permissionChecker.IsGrantedAsync(principal, definition.Name))
                granted.Add(definition.Name);
        }

        return granted;
    }

    private static ClaimsPrincipal BuildPrincipal(IdentityUser user, IEnumerable<string> roles)
    {
        var claims = new List<Claim>
        {
            new(AbpClaimTypes.UserId, user.Id.ToString()),
            new(AbpClaimTypes.UserName, user.UserName)
        };

        if (user.TenantId is { } tenantId)
            claims.Add(new Claim(AbpClaimTypes.TenantId, tenantId.ToString()));

        claims.AddRange(roles.Select(role => new Claim(AbpClaimTypes.Role, role)));

        return new ClaimsPrincipal(new ClaimsIdentity(claims, AuthenticationType));
    }
}
