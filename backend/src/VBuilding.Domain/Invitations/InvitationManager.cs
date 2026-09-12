using System.Security.Cryptography;
using System.Text;
using Volo.Abp;
using Volo.Abp.Data;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Domain.Services;
using Volo.Abp.Identity;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Invitations;

/// <summary>
/// Creates and validates invitations. The plain token is returned to the caller once, so it can
/// be put in the email; afterwards only its hash exists anywhere in the system.
/// </summary>
public class InvitationManager : DomainService
{
    private readonly IRepository<UserInvitation, Guid> _invitationRepository;
    private readonly IIdentityUserRepository _userRepository;
    private readonly IDataFilter _dataFilter;

    public InvitationManager(
        IRepository<UserInvitation, Guid> invitationRepository,
        IIdentityUserRepository userRepository,
        IDataFilter dataFilter)
    {
        _invitationRepository = invitationRepository;
        _userRepository = userRepository;
        _dataFilter = dataFilter;
    }

    /// <summary>256 bits of entropy, URL-safe so it survives being pasted into a browser bar.</summary>
    public static string GenerateToken()
    {
        var bytes = RandomNumberGenerator.GetBytes(32);
        return Convert.ToBase64String(bytes)
            .Replace('+', '-')
            .Replace('/', '_')
            .TrimEnd('=');
    }

    public static string HashToken(string token) =>
        Convert.ToBase64String(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    /// <summary>
    /// Creates a pending invitation for an address that has neither an account nor another
    /// open invitation. Returns the entity together with the one-time token for the email.
    /// </summary>
    public async Task<(UserInvitation Invitation, string Token)> CreateAsync(
        string email, IEnumerable<string> roleNames, Guid? buildingId, DateTime expiresAt)
    {
        email = email.Trim().ToLowerInvariant();

        var existingUser = await _userRepository.FindByNormalizedEmailAsync(email.ToUpperInvariant());
        if (existingUser != null)
            throw new BusinessException(VBuildingDomainErrorCodes.InvitationEmailAlreadyRegistered)
                .WithData("Email", email);

        // Ordered, because nothing stops two pending rows existing for one address; without it
        // an expired row could be renewed while a still-valid link stays alive alongside it.
        var invitations = await _invitationRepository.GetQueryableAsync();
        var pending = await AsyncExecuter.FirstOrDefaultAsync(
            invitations
                .Where(x => x.Email == email && x.Status == InvitationStatus.Pending)
                .OrderByDescending(x => x.CreationTime));

        if (pending != null && pending.IsUsable())
            throw new BusinessException(VBuildingDomainErrorCodes.InvitationAlreadySent)
                .WithData("Email", email);

        var token = GenerateToken();

        // An expired-but-still-pending invitation is reused rather than duplicated, so the
        // list does not fill up with dead rows for the same address.
        if (pending != null)
        {
            // Renew first: it validates the state, and mutating the entity before that would
            // leave the changes tracked even when the operation is reported as failed.
            pending.Renew(HashToken(token), expiresAt);
            pending.SetRoleNames(string.Join(',', roleNames));
            pending.BuildingId = buildingId;
            return (await _invitationRepository.UpdateAsync(pending), token);
        }

        var invitation = new UserInvitation(
            GuidGenerator.Create(),
            CurrentTenant.Id,
            email,
            HashToken(token),
            string.Join(',', roleNames),
            buildingId,
            expiresAt);

        return (await _invitationRepository.InsertAsync(invitation), token);
    }

    /// <summary>Issues a fresh token for an existing pending invitation.</summary>
    public async Task<(UserInvitation Invitation, string Token)> ResendAsync(
        UserInvitation invitation, DateTime expiresAt)
    {
        var token = GenerateToken();
        invitation.Renew(HashToken(token), expiresAt);
        return (await _invitationRepository.UpdateAsync(invitation), token);
    }

    /// <summary>
    /// Resolves an invitation from the token in the link. Runs without a tenant filter because
    /// the recipient is anonymous and their tenant is exactly what we are trying to discover.
    /// </summary>
    public async Task<UserInvitation?> FindByTokenAsync(string token)
    {
        if (token.IsNullOrWhiteSpace()) return null;

        var hash = HashToken(token);

        using (CurrentTenant.Change(null))
        using (_dataFilter.Disable<IMultiTenant>())
        {
            return await _invitationRepository.FirstOrDefaultAsync(x => x.TokenHash == hash);
        }
    }
}
