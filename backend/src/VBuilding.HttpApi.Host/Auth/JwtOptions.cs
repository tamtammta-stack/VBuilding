namespace VBuilding.Auth;

public class JwtOptions
{
    public const string SectionName = "Jwt";

    public string Issuer { get; set; } = "VBuilding";
    public string Audience { get; set; } = "VBuilding.Clients";

    /// <summary>Tối thiểu 32 ký tự. Ở production phải đặt qua biến môi trường/User Secrets.</summary>
    public string Key { get; set; } = default!;

    public int AccessTokenMinutes { get; set; } = 60;
    public int RefreshTokenDays { get; set; } = 14;
}
