using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VBuilding.Auth;
using Volo.Abp;
using Volo.Abp.AspNetCore.Mvc;
using Volo.Abp.Data;
using Volo.Abp.Identity;
using Volo.Abp.Identity.AspNetCore;
using Volo.Abp.MultiTenancy;
using Volo.Abp.Users;

namespace VBuilding.Controllers;

public class LoginRequest
{
    [Required] public string UserName { get; set; } = default!;
    [Required] public string Password { get; set; } = default!;

    /// <summary>Tenant name (e.g. demo). Leave empty to sign in to the host.</summary>
    public string? TenantName { get; set; }
}

public class RefreshRequest
{
    [Required] public string RefreshToken { get; set; } = default!;
}

public class LoginResponse
{
    public string AccessToken { get; set; } = default!;
    public string RefreshToken { get; set; } = default!;
    public DateTime ExpiresAt { get; set; }
    public CurrentUserProfile User { get; set; } = default!;
}

public class CurrentUserProfile
{
    public Guid Id { get; set; }
    public Guid? TenantId { get; set; }
    public string UserName { get; set; } = default!;
    public string? Name { get; set; }
    public string? Email { get; set; }
    public bool ShouldChangePassword { get; set; }
    public List<string> Roles { get; set; } = new();

    /// <summary>Granted permissions, used by the client to build its menu.</summary>
    public List<string> GrantedPermissions { get; set; } = new();

    /// <summary>Feature values of the caller's plan, so the client can hide what the plan excludes.</summary>
    public Dictionary<string, string> Features { get; set; } = new();
}

/// <summary>
/// Sign-in endpoint for SPA and mobile clients. Tokens are self-issued JWTs carrying ABP claims.
/// If full OAuth2 / OpenID Connect is needed later, replace this controller with ABP's OpenIddict module.
/// </summary>
[RemoteService]
[Route("api/auth")]
public class AuthController : AbpControllerBase
{
    private readonly IdentityUserManager _userManager;
    private readonly AbpSignInManager _signInManager;
    private readonly ITenantStore _tenantStore;
    private readonly ICurrentTenant _currentTenant;
    private readonly ICurrentUser _currentUser;
    private readonly JwtTokenService _tokenService;
    private readonly CurrentUserProfileFactory _profileFactory;

    public AuthController(
        IdentityUserManager userManager,
        AbpSignInManager signInManager,
        ITenantStore tenantStore,
        ICurrentTenant currentTenant,
        ICurrentUser currentUser,
        JwtTokenService tokenService,
        CurrentUserProfileFactory profileFactory)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _tenantStore = tenantStore;
        _currentTenant = currentTenant;
        _currentUser = currentUser;
        _tokenService = tokenService;
        _profileFactory = profileFactory;
        LocalizationResource = typeof(Localization.VBuildingResource);
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<LoginResponse> LoginAsync(LoginRequest input)
    {
        var tenantId = await ResolveTenantIdAsync(input.TenantName);

        using (_currentTenant.Change(tenantId))
        {
            var user = await _userManager.FindByNameAsync(input.UserName)
                       ?? await _userManager.FindByEmailAsync(input.UserName);

            if (user is null)
                throw new UserFriendlyException(L["InvalidUserNameOrPassword"], code: "401");

            // Checked before the password so a disabled account gets the specific message;
            // AbpSignInManager would otherwise fail first with the generic one.
            if (!user.IsActive)
                throw new UserFriendlyException(L["AccountDeactivated"], code: "403");

            var result = await _signInManager.CheckPasswordSignInAsync(user, input.Password, lockoutOnFailure: true);

            if (result.IsLockedOut)
                throw new UserFriendlyException(L["AccountLockedOut"], code: "423");

            if (!result.Succeeded)
                throw new UserFriendlyException(L["InvalidUserNameOrPassword"], code: "401");

            // Recorded here rather than on refresh, so the column reflects real sign-ins
            // instead of the background token rotation the SPA does every hour.
            user.SetProperty(VBuildingUserExtensions.LastLoginTime, DateTime.UtcNow);
            await _userManager.UpdateAsync(user);

            return await BuildResponseAsync(user);
        }
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    public async Task<LoginResponse> RefreshAsync(RefreshRequest input)
    {
        var token = _tokenService.ValidateRefreshToken(input.RefreshToken)
                    ?? throw new UserFriendlyException(L["SessionExpired"], code: "401");

        // Switch tenant first: the user lookup itself is filtered by the current tenant.
        using (_currentTenant.Change(token.TenantId))
        {
            var user = await _userManager.FindByIdAsync(token.UserId.ToString());
            if (user is null || !user.IsActive)
                throw new UserFriendlyException(L["AccountNotAvailable"], code: "403");

            return await BuildResponseAsync(user);
        }
    }

    /// <summary>Profile of the signed-in user together with permissions, used by clients to build menus.</summary>
    [HttpGet("me")]
    [Authorize]
    public async Task<CurrentUserProfile> GetCurrentUserAsync()
    {
        var user = await _userManager.GetByIdAsync(_currentUser.GetId());
        return await _profileFactory.CreateAsync(user);
    }

    // ---------------- helpers ----------------

    private async Task<Guid?> ResolveTenantIdAsync(string? tenantName)
    {
        if (tenantName.IsNullOrWhiteSpace()) return null;

        var tenant = await _tenantStore.FindAsync(tenantName!.Trim());
        if (tenant is null) throw new UserFriendlyException(L["TenantNotFound", tenantName!], code: "401");

        return tenant.Id;
    }

    private async Task<LoginResponse> BuildResponseAsync(IdentityUser user)
    {
        var roles = await _userManager.GetRolesAsync(user);
        var (accessToken, expiresAt) = _tokenService.CreateAccessToken(user, roles);
        var (refreshToken, _) = _tokenService.CreateRefreshToken(user);

        return new LoginResponse
        {
            AccessToken = accessToken,
            RefreshToken = refreshToken,
            ExpiresAt = expiresAt,
            User = await _profileFactory.CreateAsync(user)
        };
    }
}
