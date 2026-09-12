using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Identity;
using Volo.Abp.Security.Claims;

namespace VBuilding.Auth;

/// <summary>
/// Issues JWTs carrying the claim types ABP understands (AbpClaimTypes), so that ICurrentUser,
/// ICurrentTenant and IPermissionChecker keep working without OpenIddict.
/// </summary>
public class JwtTokenService : ITransientDependency
{
    public const string RefreshTokenClaimType = "token_type";
    public const string RefreshTokenClaimValue = "refresh";

    private readonly JwtOptions _options;

    public JwtTokenService(IOptions<JwtOptions> options) => _options = options.Value;

    public (string Token, DateTime ExpiresAt) CreateAccessToken(IdentityUser user, IEnumerable<string> roles)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new(AbpClaimTypes.UserId, user.Id.ToString()),
            new(AbpClaimTypes.UserName, user.UserName),
            new(AbpClaimTypes.Name, user.Name ?? user.UserName),
            new(AbpClaimTypes.Email, user.Email ?? string.Empty)
        };

        if (user.TenantId is { } tenantId)
            claims.Add(new Claim(AbpClaimTypes.TenantId, tenantId.ToString()));

        claims.AddRange(roles.Select(role => new Claim(AbpClaimTypes.Role, role)));

        return CreateToken(claims, DateTime.UtcNow.AddMinutes(_options.AccessTokenMinutes));
    }

    public (string Token, DateTime ExpiresAt) CreateRefreshToken(IdentityUser user)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new(AbpClaimTypes.UserId, user.Id.ToString()),
            new(RefreshTokenClaimType, RefreshTokenClaimValue)
        };

        if (user.TenantId is { } tenantId)
            claims.Add(new Claim(AbpClaimTypes.TenantId, tenantId.ToString()));

        return CreateToken(claims, DateTime.UtcNow.AddDays(_options.RefreshTokenDays));
    }

    /// <summary>
    /// Validates a refresh token and returns the user together with the tenant it belongs to.
    /// The tenant matters: without it the user lookup runs in the host scope and finds nobody.
    /// </summary>
    public (Guid UserId, Guid? TenantId)? ValidateRefreshToken(string refreshToken)
    {
        try
        {
            var principal = new JwtSecurityTokenHandler().ValidateToken(refreshToken, new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = _options.Issuer,
                ValidAudience = _options.Audience,
                IssuerSigningKey = SigningKey,
                ClockSkew = TimeSpan.FromMinutes(1)
            }, out _);

            if (principal.FindFirstValue(RefreshTokenClaimType) != RefreshTokenClaimValue) return null;
            if (!Guid.TryParse(principal.FindFirstValue(AbpClaimTypes.UserId), out var userId)) return null;

            var tenantId = Guid.TryParse(principal.FindFirstValue(AbpClaimTypes.TenantId), out var parsed)
                ? parsed
                : (Guid?)null;

            return (userId, tenantId);
        }
        catch
        {
            return null;
        }
    }

    private SymmetricSecurityKey SigningKey => new(Encoding.UTF8.GetBytes(_options.Key));

    private (string Token, DateTime ExpiresAt) CreateToken(IEnumerable<Claim> claims, DateTime expiresAt)
    {
        var token = new JwtSecurityToken(
            issuer: _options.Issuer,
            audience: _options.Audience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: expiresAt,
            signingCredentials: new SigningCredentials(SigningKey, SecurityAlgorithms.HmacSha256));

        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }
}
