using VBuilding.Buildings;
using VBuilding.Features;
using VBuilding.Plans.Dtos;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Plans;

/// <summary>
/// Answers "how much of my plan have I used up" for the workspace making the call.
///
/// Separate from PlanAppService because it asks a different question from the rest of that
/// service: the catalogue endpoints are the operator looking at what is being sold, this one is a
/// customer looking at their own ceiling. The counts also come from several repositories, which is
/// a dependency list the CRUD service has no use for.
/// </summary>
public class PlanUsageReader : ITransientDependency
{
    /// <summary>The whole-module switches, in the order the plan card shows them.</summary>
    private static readonly string[] ModuleFeatures =
    {
        VBuildingFeatures.Modules.Reports,
        VBuildingFeatures.Modules.ReportExport,
        VBuildingFeatures.Modules.Invitations,
        VBuildingFeatures.Modules.ExcelImport
    };

    private readonly IRepository<TenantPlan, Guid> _tenantPlanRepository;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly StaffAccountQuota _staffAccounts;
    private readonly PlanLimitChecker _planLimits;
    private readonly PlanManager _planManager;
    private readonly ICurrentTenant _currentTenant;

    public PlanUsageReader(
        IRepository<TenantPlan, Guid> tenantPlanRepository,
        IRepository<Building, Guid> buildingRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        StaffAccountQuota staffAccounts,
        PlanLimitChecker planLimits,
        PlanManager planManager,
        ICurrentTenant currentTenant)
    {
        _tenantPlanRepository = tenantPlanRepository;
        _buildingRepository = buildingRepository;
        _apartmentRepository = apartmentRepository;
        _staffAccounts = staffAccounts;
        _planLimits = planLimits;
        _planManager = planManager;
        _currentTenant = currentTenant;
    }

    public async Task<PlanUsageDto> ReadAsync()
    {
        // Outside a workspace there is nothing to report. The host is exempt from every plan
        // check, so an empty answer is the truthful one; counting the host's zero buildings
        // against the free tier's ceiling would invent a subscription nobody sold.
        if (_currentTenant.Id is not { } tenantId) return new PlanUsageDto();

        var usage = await ReadSubscriptionAsync(tenantId);
        usage.Quotas = await ReadQuotasAsync();
        usage.Modules = await ReadModulesAsync();

        return usage;
    }

    // ---------------- helpers ----------------

    /// <summary>
    /// The tier actually in force, which is not always the tier that was sold.
    ///
    /// A subscription that has lapsed — or a workspace that never had one — resolves its features
    /// against the defined defaults, so reporting the expired tier here would have the dashboard
    /// promise ceilings the checks no longer honour. The default plan is what the customer is
    /// really on, and the expiry date is only shown while it still means something.
    ///
    /// TenantPlan is host data and therefore carries no automatic tenant filter: the predicate on
    /// the caller's own id is the only thing standing between one customer and another customer's
    /// subscription, so it is written here rather than left to a shared query builder.
    /// </summary>
    private async Task<PlanUsageDto> ReadSubscriptionAsync(Guid tenantId)
    {
        var subscription = await _tenantPlanRepository.FirstOrDefaultAsync(x => x.TenantId == tenantId);
        var inForce = await _planManager.GetCurrentPlanAsync(tenantId);
        var plan = inForce ?? await _planManager.GetDefaultPlanAsync();

        return new PlanUsageDto
        {
            PlanId = plan?.Id,
            PlanCode = plan?.Code,
            PlanName = plan?.Name,
            ExpiresAt = inForce is null ? null : subscription?.ExpiresAt
        };
    }

    private async Task<List<PlanQuotaDto>> ReadQuotasAsync()
    {
        var buildings = await BuildQuotaAsync(
            VBuildingFeatures.Limits.MaxBuildings, await _buildingRepository.GetCountAsync(),
            VBuildingFeatures.FreeTier.MaxBuildings);
        var apartments = await BuildQuotaAsync(
            VBuildingFeatures.Limits.MaxApartments, await _apartmentRepository.GetCountAsync(),
            VBuildingFeatures.FreeTier.MaxApartments);
        var staff = await BuildQuotaAsync(
            VBuildingFeatures.Limits.MaxStaffAccounts, await _staffAccounts.CountAsync(),
            VBuildingFeatures.FreeTier.MaxStaffAccounts);

        return new List<PlanQuotaDto> { buildings, apartments, staff };
    }

    /// <summary>
    /// One quota row. <paramref name="fallback"/> is the free-tier figure the checker itself would
    /// apply to an unreadable value, so the card shows the ceiling that would really be enforced.
    /// </summary>
    private async Task<PlanQuotaDto> BuildQuotaAsync(string feature, long used, long fallback) =>
        new()
        {
            Feature = feature,
            Used = used,

            // Null here means the same thing it means to PlanLimitChecker: no ceiling at all.
            Limit = await _planLimits.GetLimitAsync(feature, fallback)
        };

    private async Task<List<PlanModuleDto>> ReadModulesAsync()
    {
        var modules = new List<PlanModuleDto>();

        foreach (var feature in ModuleFeatures)
        {
            modules.Add(new PlanModuleDto
            {
                Feature = feature,
                Enabled = await _planLimits.IsEnabledAsync(feature)
            });
        }

        return modules;
    }
}
