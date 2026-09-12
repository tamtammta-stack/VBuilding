using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using VBuilding.Buildings;
using VBuilding.Features;
using VBuilding.Invitations.Dtos;
using VBuilding.Permissions;
using VBuilding.Plans;
using VBuilding.Settings;
using Volo.Abp;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Identity;
using Volo.Abp.MultiTenancy;
using Volo.Abp.TenantManagement;
using Volo.Abp.Uow;

namespace VBuilding.Invitations;

/// <summary>
/// Invitation workflow: an administrator sends links by email, the recipient opens one and picks
/// their own user name and password. The two accept endpoints are anonymous, because the person
/// following the link has no account yet.
/// </summary>
[Authorize(VBuildingPermissions.Invitations.Default)]
public class InvitationAppService : VBuildingAppService
{
    private readonly IRepository<UserInvitation, Guid> _invitationRepository;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<IdentityUser, Guid> _userRepository;
    private readonly IRepository<IdentityRole, Guid> _roleRepository;
    private readonly ITenantRepository _tenantRepository;
    private readonly InvitationManager _invitationManager;
    private readonly IInvitationEmailSender _emailSender;
    private readonly IdentityUserManager _userManager;
    private readonly IUnitOfWorkManager _unitOfWorkManager;
    private readonly PlanLimitChecker _planLimits;
    private readonly StaffAccountQuota _staffAccounts;

    public InvitationAppService(
        IRepository<UserInvitation, Guid> invitationRepository,
        IRepository<Building, Guid> buildingRepository,
        IRepository<IdentityUser, Guid> userRepository,
        IRepository<IdentityRole, Guid> roleRepository,
        ITenantRepository tenantRepository,
        InvitationManager invitationManager,
        IInvitationEmailSender emailSender,
        IdentityUserManager userManager,
        IUnitOfWorkManager unitOfWorkManager,
        PlanLimitChecker planLimits,
        StaffAccountQuota staffAccounts)
    {
        _invitationRepository = invitationRepository;
        _buildingRepository = buildingRepository;
        _userRepository = userRepository;
        _roleRepository = roleRepository;
        _tenantRepository = tenantRepository;
        _invitationManager = invitationManager;
        _emailSender = emailSender;
        _userManager = userManager;
        _unitOfWorkManager = unitOfWorkManager;
        _planLimits = planLimits;
        _staffAccounts = staffAccounts;
    }

    public async Task<PagedResultDto<InvitationDto>> GetListAsync(GetInvitationListInput input)
    {
        var invitations = await _invitationRepository.GetQueryableAsync();
        var buildings = await _buildingRepository.GetQueryableAsync();
        var users = await _userRepository.GetQueryableAsync();

        var query = from invitation in invitations
                    join building in buildings on invitation.BuildingId equals building.Id into b
                    from building in b.DefaultIfEmpty()
                    join user in users on invitation.CreatorId equals (Guid?)user.Id into u
                    from user in u.DefaultIfEmpty()
                    select new { invitation, BuildingName = building.Name, InvitedBy = user.UserName };

        if (!input.Filter.IsNullOrWhiteSpace())
        {
            var filter = input.Filter!.Trim().ToLowerInvariant();
            query = query.Where(x => x.invitation.Email.Contains(filter));
        }

        if (input.Status is { } status)
            query = query.Where(x => x.invitation.Status == status);

        var totalCount = await AsyncExecuter.CountAsync(query);
        var rows = await AsyncExecuter.ToListAsync(
            query.OrderByDescending(x => x.invitation.CreationTime)
                .Skip(input.SkipCount)
                .Take(input.MaxResultCount));

        // Mapping runs after materialisation: IsExpired and GetRoleNames are entity code
        // that EF Core cannot translate into SQL.
        var now = Clock.Now;
        var items = rows
            .Select(row => InvitationDtoMapper.ToDto(row.invitation, row.BuildingName, row.InvitedBy, now))
            .ToList();

        return new PagedResultDto<InvitationDto>(totalCount, items);
    }

    /// <summary>
    /// Sends one invitation per address. One bad address does not sink the batch: the caller
    /// gets back which ones went out and why the others did not.
    /// </summary>
    [Authorize(VBuildingPermissions.Invitations.Create)]
    public async Task<InvitationResultDto> CreateAsync(CreateInvitationsDto input)
    {
        await _planLimits.CheckEnabledAsync(
            VBuildingFeatures.Modules.Invitations, L["Module:Invitations"].Value);

        var emails = InvitationEmailParser.Split(input.Emails);
        if (emails.Count == 0)
            throw new BusinessException(VBuildingDomainErrorCodes.InvitationNoRecipients);

        if (emails.Count > VBuildingConsts.Invitations.MaxRecipientsPerRequest)
            throw new UserFriendlyException(
                L["TooManyRecipients", VBuildingConsts.Invitations.MaxRecipientsPerRequest]);

        var roleNames = await ValidateRolesAsync(input.RoleNames);
        var expiresAt = await ResolveExpiryAsync(input.ExpiresAt);

        if (input.BuildingId is { } buildingId && !await _buildingRepository.AnyAsync(x => x.Id == buildingId))
            throw new UserFriendlyException(L["BuildingNotFound"]);

        var invitedBy = CurrentUser.Name ?? CurrentUser.UserName;
        var result = new InvitationResultDto();

        foreach (var email in emails)
            await InviteOneAsync(email, roleNames, input.BuildingId, expiresAt, invitedBy, result);

        return result;
    }

    [Authorize(VBuildingPermissions.Invitations.Resend)]
    public async Task<InvitationDto> ResendAsync(Guid id)
    {
        var invitation = await _invitationRepository.GetAsync(id);

        if (invitation.Status != InvitationStatus.Pending)
            throw new BusinessException(VBuildingDomainErrorCodes.InvitationNotPending);

        var expiresAt = await ResolveExpiryAsync(null);
        var invitedBy = CurrentUser.Name ?? CurrentUser.UserName;
        var (updated, token) = await _invitationManager.ResendAsync(invitation, expiresAt);

        // Sent inside the ambient unit of work on purpose: throwing here rolls the renewal back,
        // so a failed delivery leaves the previous link working instead of invalidating it.
        if (!await _emailSender.SendAsync(updated, token, invitedBy))
            throw new UserFriendlyException(L["InvitationEmailNotDelivered"]);

        return await MapAsync(updated);
    }

    [Authorize(VBuildingPermissions.Invitations.Revoke)]
    public async Task<InvitationDto> RevokeAsync(Guid id)
    {
        var invitation = await _invitationRepository.GetAsync(id);
        invitation.Revoke();
        await _invitationRepository.UpdateAsync(invitation);
        return await MapAsync(invitation);
    }

    [Authorize(VBuildingPermissions.Invitations.Revoke)]
    public async Task DeleteAsync(Guid id)
    {
        var invitation = await _invitationRepository.GetAsync(id);

        if (invitation.Status == InvitationStatus.Accepted)
            throw new BusinessException(VBuildingDomainErrorCodes.InvitationAlreadyAccepted);

        await _invitationRepository.DeleteAsync(invitation);
    }

    /// <summary>
    /// Shows the recipient what they are about to accept. Anonymous by design, and returns only
    /// the address the invitation was sent to plus the roles — nothing else about the workspace.
    /// </summary>
    [AllowAnonymous]
    public async Task<InvitationPreviewDto> GetByTokenAsync(string token)
    {
        var invitation = await _invitationManager.FindByTokenAsync(token);

        if (invitation == null)
            throw new BusinessException(VBuildingDomainErrorCodes.InvitationInvalidToken);

        if (invitation.Status == InvitationStatus.Accepted)
            throw new BusinessException(VBuildingDomainErrorCodes.InvitationAlreadyAccepted);

        if (!invitation.IsUsable(Clock.Now))
            throw new BusinessException(VBuildingDomainErrorCodes.InvitationExpired);

        string? tenantName = null;
        if (invitation.TenantId is { } tenantId)
        {
            // The tenant table lives in the host, so the lookup has to leave the tenant scope.
            using (CurrentTenant.Change(null))
            {
                tenantName = (await _tenantRepository.FindAsync(tenantId))?.Name;
            }
        }

        return new InvitationPreviewDto
        {
            Email = invitation.Email,
            RoleNames = invitation.GetRoleNames().ToList(),
            TenantName = tenantName,
            ExpiresAt = invitation.ExpiresAt
        };
    }

    /// <summary>
    /// Creates the account behind an invitation. Everything runs inside the invitation's tenant,
    /// so the new user lands in the workspace that invited them rather than the host.
    /// </summary>
    [AllowAnonymous]
    public async Task AcceptAsync(AcceptInvitationDto input)
    {
        var invitation = await _invitationManager.FindByTokenAsync(input.Token);

        if (invitation == null)
            throw new BusinessException(VBuildingDomainErrorCodes.InvitationInvalidToken);

        if (!invitation.IsUsable(Clock.Now))
            throw new BusinessException(
                invitation.Status == InvitationStatus.Accepted
                    ? VBuildingDomainErrorCodes.InvitationAlreadyAccepted
                    : VBuildingDomainErrorCodes.InvitationExpired);

        var roles = invitation.GetRoleNames();

        using (CurrentTenant.Change(invitation.TenantId))
        {
            // Inside the tenant scope, because both the seat count and the plan behind it belong
            // to the workspace being joined rather than to whoever is following the link.
            await _staffAccounts.CheckAsync(roles);

            var user = new IdentityUser(
                GuidGenerator.Create(),
                input.UserName.Trim(),
                invitation.Email,
                invitation.TenantId);

            user.Name = input.Name?.Trim();
            user.SetPhoneNumber(input.PhoneNumber?.Trim(), false);

            // The address was proven by the fact that the person received the token there.
            user.SetEmailConfirmed(true);

            (await _userManager.CreateAsync(user, input.Password)).CheckErrors();

            if (roles.Count > 0)
                (await _userManager.AddToRolesAsync(user, roles)).CheckErrors();

            invitation.Accept(user.Id);
            await _invitationRepository.UpdateAsync(invitation);
        }
    }

    // --- helpers -------------------------------------------------------------------------

    /// <summary>
    /// Invites a single address and records the outcome on <paramref name="result"/>. Nothing
    /// thrown in here escapes: one bad address must not sink the rest of the batch.
    /// </summary>
    private async Task InviteOneAsync(string email, List<string> roleNames, Guid? buildingId,
        DateTime expiresAt, string? invitedBy, InvitationResultDto result)
    {
        if (!InvitationEmailParser.IsValid(email) || email.Length > VBuildingConsts.MaxLengths.Email)
        {
            result.Failed.Add(InvitationDtoMapper.Failure(email, L["InvalidEmail"].Value));
            return;
        }

        try
        {
            var (invitation, token) = await CreateInvitationAsync(email, roleNames, buildingId, expiresAt);

            if (await _emailSender.SendAsync(invitation, token, invitedBy))
            {
                result.Sent.Add(email);
            }
            else
            {
                // The invitation exists and can be re-sent from the list, so this is reported
                // as a delivery problem rather than a failed invitation.
                result.Failed.Add(InvitationDtoMapper.Failure(email, L["InvitationEmailNotDelivered"].Value));
            }
        }
        catch (BusinessException ex)
        {
            result.Failed.Add(InvitationDtoMapper.Failure(email, LocalizeErrorCode(ex)));
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Could not create the invitation for {Email}", email);
            result.Failed.Add(InvitationDtoMapper.Failure(email, L["InvitationFailed"].Value));
        }
    }

    /// <summary>
    /// Each address gets its own committed unit of work. The row must be durable before its link
    /// is emailed, and a failure on one address must not roll back the ones whose emails have
    /// already left.
    /// </summary>
    private async Task<(UserInvitation Invitation, string Token)> CreateInvitationAsync(
        string email, List<string> roleNames, Guid? buildingId, DateTime expiresAt)
    {
        using var uow = _unitOfWorkManager.Begin(requiresNew: true, isTransactional: true);

        var created = await _invitationManager.CreateAsync(email, roleNames, buildingId, expiresAt);
        await uow.CompleteAsync();

        return created;
    }

    private async Task<InvitationDto> MapAsync(UserInvitation invitation)
    {
        string? buildingName = null;
        if (invitation.BuildingId is { } buildingId)
            buildingName = (await _buildingRepository.FindAsync(buildingId))?.Name;

        // The inviter is whoever created the row, not whoever is re-sending or revoking it now.
        string? invitedBy = null;
        if (invitation.CreatorId is { } creatorId)
            invitedBy = (await _userRepository.FindAsync(creatorId))?.UserName;

        return InvitationDtoMapper.ToDto(invitation, buildingName, invitedBy, Clock.Now);
    }

    /// <summary>Rejects role names that do not exist, so an invitation can never grant nothing silently.</summary>
    private async Task<List<string>> ValidateRolesAsync(IEnumerable<string> requested)
    {
        var names = requested
            .Where(x => !x.IsNullOrWhiteSpace())
            .Select(x => x.Trim())
            .Distinct()
            .ToList();

        if (names.Count == 0) return names;

        var roles = await _roleRepository.GetQueryableAsync();
        var existing = await AsyncExecuter.ToListAsync(
            roles.Where(r => names.Contains(r.Name)).Select(r => r.Name));

        var missing = names.Except(existing, StringComparer.OrdinalIgnoreCase).ToList();
        if (missing.Count > 0)
            throw new UserFriendlyException(L["RoleNotFound", string.Join(", ", missing)]);

        return existing;
    }

    private async Task<DateTime> ResolveExpiryAsync(DateTime? requested)
    {
        var configured = await SettingProvider.GetOrNullAsync(VBuildingSettings.Invitations.ValidDays);
        var days = int.TryParse(configured, out var parsed) && parsed > 0
            ? parsed
            : VBuildingConsts.Invitations.DefaultValidDays;

        if (requested is null) return Clock.Now.AddDays(days);

        // A caller-supplied date is honoured, but never beyond the hard ceiling and never in the past.
        var value = requested.Value;
        var ceiling = Clock.Now.AddDays(VBuildingConsts.Invitations.MaxValidDays);
        var floor = Clock.Now.AddHours(VBuildingConsts.Invitations.MinValidHours);

        return value > ceiling ? ceiling : value < floor ? floor : value;
    }

    /// <summary>Turns a domain error code into the message the admin should read next to the address.</summary>
    private string LocalizeErrorCode(BusinessException exception) =>
        exception.Code switch
        {
            VBuildingDomainErrorCodes.InvitationEmailAlreadyRegistered => L["InvitationEmailAlreadyRegistered"].Value,
            VBuildingDomainErrorCodes.InvitationAlreadySent => L["InvitationAlreadySent"].Value,
            _ => exception.Message
        };
}
