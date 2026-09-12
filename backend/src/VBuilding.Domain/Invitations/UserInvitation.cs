using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Invitations;

public enum InvitationStatus
{
    /// <summary>Sent, still waiting for the recipient to accept.</summary>
    Pending = 0,

    /// <summary>The recipient created their account through the invitation link.</summary>
    Accepted = 1,

    /// <summary>Cancelled by an administrator before it was accepted.</summary>
    Revoked = 2
}

/// <summary>
/// An emailed invitation to join the workspace. The link carries a random token; only the
/// SHA-256 hash of that token is stored, so a leaked database row cannot be turned back into
/// a working link.
/// </summary>
public class UserInvitation : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }

    public string Email { get; private set; }

    /// <summary>Base64 of SHA-256(token). The plain token only ever exists in the email.</summary>
    public string TokenHash { get; private set; }

    /// <summary>Comma-separated role names granted when the invitation is accepted.</summary>
    public string RoleNames { get; private set; }

    /// <summary>Optional building the invited user will work on; stored for the welcome email only.</summary>
    public Guid? BuildingId { get; set; }

    public DateTime ExpiresAt { get; private set; }
    public InvitationStatus Status { get; private set; } = InvitationStatus.Pending;

    public DateTime? AcceptedAt { get; private set; }
    public Guid? AcceptedUserId { get; private set; }

    public DateTime LastSentAt { get; private set; }

    /// <summary>How many times the email has gone out, including the first one.</summary>
    public int SendCount { get; private set; }

    private UserInvitation()
    {
    }

    public UserInvitation(Guid id, Guid? tenantId, string email, string tokenHash,
        string roleNames, Guid? buildingId, DateTime expiresAt) : base(id)
    {
        TenantId = tenantId;
        // Normalised before the length check, so the stored value is the one that was validated.
        Email = Check.NotNullOrWhiteSpace(
            email?.Trim().ToLowerInvariant(), nameof(email), VBuildingConsts.MaxLengths.Email);
        TokenHash = Check.NotNullOrWhiteSpace(tokenHash, nameof(tokenHash), VBuildingConsts.MaxLengths.TokenHash);
        SetRoleNames(roleNames);
        BuildingId = buildingId;
        ExpiresAt = expiresAt;
        LastSentAt = DateTime.UtcNow;
        SendCount = 1;
    }

    /// <summary>An invitation is only usable while pending and inside its validity window.</summary>
    public bool IsUsable(DateTime? asOf = null) =>
        Status == InvitationStatus.Pending && ExpiresAt > (asOf ?? DateTime.UtcNow);

    public bool IsExpired(DateTime? asOf = null) =>
        Status == InvitationStatus.Pending && ExpiresAt <= (asOf ?? DateTime.UtcNow);

    /// <summary>Issues a new token and pushes the expiry out; used when re-sending the email.</summary>
    public UserInvitation Renew(string tokenHash, DateTime expiresAt)
    {
        if (Status != InvitationStatus.Pending)
            throw new BusinessException(VBuildingDomainErrorCodes.InvitationNotPending);

        TokenHash = Check.NotNullOrWhiteSpace(tokenHash, nameof(tokenHash), VBuildingConsts.MaxLengths.TokenHash);
        ExpiresAt = expiresAt;
        LastSentAt = DateTime.UtcNow;
        SendCount++;
        return this;
    }

    public UserInvitation Revoke()
    {
        if (Status == InvitationStatus.Accepted)
            throw new BusinessException(VBuildingDomainErrorCodes.InvitationAlreadyAccepted);

        Status = InvitationStatus.Revoked;
        return this;
    }

    public UserInvitation Accept(Guid userId)
    {
        if (Status == InvitationStatus.Accepted)
            throw new BusinessException(VBuildingDomainErrorCodes.InvitationAlreadyAccepted);

        if (!IsUsable())
            throw new BusinessException(VBuildingDomainErrorCodes.InvitationExpired);

        Status = InvitationStatus.Accepted;
        AcceptedAt = DateTime.UtcNow;
        AcceptedUserId = userId;

        // The token has served its purpose; overwrite it so the link cannot be replayed
        // even if the row is later flipped back to pending by hand.
        TokenHash = Guid.NewGuid().ToString("N");
        return this;
    }

    /// <summary>
    /// Single entry point for the role list, so the length cap is enforced on creation and on
    /// renewal alike instead of surfacing as a truncation error at save time.
    /// </summary>
    public UserInvitation SetRoleNames(string? roleNames)
    {
        RoleNames = Check.Length(roleNames ?? string.Empty, nameof(roleNames),
            VBuildingConsts.MaxLengths.RoleNames)!;
        return this;
    }

    public IReadOnlyList<string> GetRoleNames() =>
        RoleNames.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
}
