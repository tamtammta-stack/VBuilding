using Microsoft.Extensions.Localization;
using VBuilding.Features;
using VBuilding.Localization;
using VBuilding.Permissions;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Identity;
using Volo.Abp.Linq;

namespace VBuilding.Plans;

/// <summary>
/// The plan's ceiling on how many people run the workspace.
///
/// Residents are deliberately outside the count. A workspace is sold on the size of the team
/// operating it, not on the size of the building: billing per resident would give a management
/// board a reason to keep residents off the system, which is the opposite of what the product is
/// for. The rule is therefore "an account holding any role other than resident occupies a seat",
/// which also means an account with no role yet — invited but not given a job — costs nothing.
///
/// The count is taken from the accounts that exist rather than from the invitations sent, because
/// an invitation may never be accepted and a seat that nobody uses should not be charged for.
/// </summary>
public class StaffAccountQuota : ITransientDependency
{
    private readonly IRepository<IdentityUser, Guid> _userRepository;
    private readonly IRepository<IdentityRole, Guid> _roleRepository;
    private readonly PlanLimitChecker _planLimits;
    private readonly IAsyncQueryableExecuter _asyncExecuter;
    private readonly IStringLocalizer<VBuildingResource> _localizer;

    public StaffAccountQuota(
        IRepository<IdentityUser, Guid> userRepository,
        IRepository<IdentityRole, Guid> roleRepository,
        PlanLimitChecker planLimits,
        IAsyncQueryableExecuter asyncExecuter,
        IStringLocalizer<VBuildingResource> localizer)
    {
        _userRepository = userRepository;
        _roleRepository = roleRepository;
        _planLimits = planLimits;
        _asyncExecuter = asyncExecuter;
        _localizer = localizer;
    }

    /// <summary>
    /// Refuses one more account when the roles it is about to be given occupy a seat and the plan
    /// has none left. Call it before the account is created, never after.
    /// </summary>
    public async Task CheckAsync(IEnumerable<string> roleNames)
    {
        if (!OccupiesSeat(roleNames)) return;

        await CheckAgainstPlanAsync(await CountAsync());
    }

    /// <summary>
    /// Refuses a role grant that has already been written, which is where the seat is really taken.
    ///
    /// The account being granted is left out of the count on purpose: by the time the entity event
    /// that calls this fires, its role row exists, so counting it would compare a workspace against
    /// its own ceiling plus one. Excluding it asks the right question — "how many seats were taken
    /// before this account claimed one" — and answers it correctly for an existing staff member
    /// picking up a second role, who was already paying for the seat they hold.
    /// </summary>
    public async Task CheckRoleGrantAsync(Guid userId, Guid roleId)
    {
        if (!await IsStaffRoleAsync(roleId)) return;

        await CheckAgainstPlanAsync(await CountAsync(excludedUserId: userId));
    }

    /// <summary>How many accounts of this workspace currently hold a non-resident role.</summary>
    public async Task<int> CountAsync(Guid? excludedUserId = null)
    {
        var staffRoleIds = await GetStaffRoleIdsAsync();
        if (staffRoleIds.Count == 0) return 0;

        var users = await _userRepository.GetQueryableAsync();
        var staff = users.Where(u => u.Roles.Any(role => staffRoleIds.Contains(role.RoleId)));

        if (excludedUserId is { } skipped) staff = staff.Where(u => u.Id != skipped);

        return await _asyncExecuter.CountAsync(staff);
    }

    // ---------------- helpers ----------------

    private async Task CheckAgainstPlanAsync(int occupiedSeats) =>
        await _planLimits.CheckLimitAsync(
            VBuildingFeatures.Limits.MaxStaffAccounts,
            occupiedSeats,
            _localizer["Resource:StaffAccounts"].Value,
            VBuildingFeatures.FreeTier.MaxStaffAccounts);

    private static bool OccupiesSeat(IEnumerable<string> roleNames) =>
        roleNames.Any(name => !name.IsNullOrWhiteSpace() &&
                              !string.Equals(name, VBuildingRoles.Resident,
                                  StringComparison.OrdinalIgnoreCase));

    /// <summary>
    /// Whether one role costs a seat. Goes through the same name rule as <see cref="OccupiesSeat"/>
    /// so there is still exactly one answer to "which accounts count"; a role that has since been
    /// deleted costs nothing.
    /// </summary>
    private async Task<bool> IsStaffRoleAsync(Guid roleId)
    {
        var role = await _roleRepository.FindAsync(roleId);
        return role is not null && OccupiesSeat(new[] { role.Name });
    }

    /// <summary>
    /// Materialised before it is used: the id list goes into an expression tree EF Core has to
    /// translate, and there are only ever a handful of roles.
    /// </summary>
    private async Task<List<Guid>> GetStaffRoleIdsAsync()
    {
        var residentRole = VBuildingRoles.Resident.ToUpperInvariant();
        var roles = await _roleRepository.GetQueryableAsync();

        return await _asyncExecuter.ToListAsync(
            roles.Where(r => r.NormalizedName != residentRole).Select(r => r.Id));
    }
}
