using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VBuilding.Auth;
using Volo.Abp;
using Volo.Abp.AspNetCore.Mvc;
using Volo.Abp.Authorization.Permissions;
using Volo.Abp.Identity;
using Volo.Abp.Identity.AspNetCore;
using Volo.Abp.MultiTenancy;
using Volo.Abp.Security.Claims;
using Volo.Abp.Users;

namespace VBuilding.Controllers;

public class LoginRequest
{
    [Required] public string UserName { get; set; } = default!;
    [Required] public string Password { get; set; } = default!;

    /// <summary>Tên tenant (vd: demo). Bỏ trống để đăng nhập vào host.</summary>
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

    /// <summary>Danh sách permission đã được cấp, dùng để dựng menu ở phía client.</summary>
    public List<string> GrantedPermissions { get; set; } = new();
}

/// <summary>
/// Điểm đăng nhập cho SPA/mobile. Token là JWT tự phát hành, mang đúng claim của ABP.
/// Nếu sau này cần OAuth2/OpenID Connect đầy đủ thì thay controller này bằng module OpenIddict của ABP.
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
    private readonly IPermissionDefinitionManager _permissionDefinitionManager;
    private readonly IPermissionChecker _permissionChecker;
    private readonly JwtTokenService _tokenService;

    public AuthController(
        IdentityUserManager userManager,
        AbpSignInManager signInManager,
        ITenantStore tenantStore,
        ICurrentTenant currentTenant,
        ICurrentUser currentUser,
        IPermissionDefinitionManager permissionDefinitionManager,
        IPermissionChecker permissionChecker,
        JwtTokenService tokenService)
    {
        _userManager = userManager;
        _signInManager = signInManager;
        _tenantStore = tenantStore;
        _currentTenant = currentTenant;
        _currentUser = currentUser;
        _permissionDefinitionManager = permissionDefinitionManager;
        _permissionChecker = permissionChecker;
        _tokenService = tokenService;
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
                throw new UserFriendlyException(L["Tài khoản hoặc mật khẩu không đúng."], code: "401");

            var result = await _signInManager.CheckPasswordSignInAsync(user, input.Password, lockoutOnFailure: true);

            if (result.IsLockedOut)
                throw new UserFriendlyException(L["Tài khoản đang bị khóa tạm thời, vui lòng thử lại sau."], code: "423");

            if (!result.Succeeded)
                throw new UserFriendlyException(L["Tài khoản hoặc mật khẩu không đúng."], code: "401");

            if (!user.IsActive)
                throw new UserFriendlyException(L["Tài khoản đã bị vô hiệu hóa."], code: "403");

            return await BuildResponseAsync(user);
        }
    }

    [HttpPost("refresh")]
    [AllowAnonymous]
    public async Task<LoginResponse> RefreshAsync(RefreshRequest input)
    {
        var userId = _tokenService.ValidateRefreshToken(input.RefreshToken)
                     ?? throw new UserFriendlyException(L["Phiên đăng nhập đã hết hạn."], code: "401");

        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user is null || !user.IsActive)
            throw new UserFriendlyException(L["Tài khoản không khả dụng."], code: "403");

        using (_currentTenant.Change(user.TenantId))
        {
            return await BuildResponseAsync(user);
        }
    }

    /// <summary>Thông tin tài khoản đang đăng nhập kèm quyền — client dùng để dựng menu.</summary>
    [HttpGet("me")]
    [Authorize]
    public async Task<CurrentUserProfile> GetCurrentUserAsync()
    {
        var user = await _userManager.GetByIdAsync(_currentUser.GetId());
        return await BuildProfileAsync(user);
    }

    // ---------------- helpers ----------------

    private async Task<Guid?> ResolveTenantIdAsync(string? tenantName)
    {
        if (tenantName.IsNullOrWhiteSpace()) return null;

        var tenant = await _tenantStore.FindAsync(tenantName!.Trim());
        if (tenant is null) throw new UserFriendlyException(L["Không tìm thấy tenant {0}.", tenantName!], code: "401");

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
            User = await BuildProfileAsync(user)
        };
    }

    private async Task<CurrentUserProfile> BuildProfileAsync(IdentityUser user)
    {
        var roles = await _userManager.GetRolesAsync(user);

        // IPermissionChecker làm việc trên ClaimsPrincipal, nên dựng principal đúng bằng
        // bộ claim sẽ nằm trong access token để kết quả khớp với lúc gọi API thật.
        var principal = BuildPrincipal(user, roles);

        var granted = new List<string>();
        foreach (var definition in await _permissionDefinitionManager.GetPermissionsAsync())
        {
            if (await _permissionChecker.IsGrantedAsync(principal, definition.Name))
                granted.Add(definition.Name);
        }

        return new CurrentUserProfile
        {
            Id = user.Id,
            TenantId = user.TenantId,
            UserName = user.UserName,
            Name = user.Name,
            Email = user.Email,
            ShouldChangePassword = user.ShouldChangePasswordOnNextLogin,
            Roles = roles.ToList(),
            GrantedPermissions = granted
        };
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

        return new ClaimsPrincipal(new ClaimsIdentity(claims, "Bearer"));
    }
}
