using VBuilding.Features;
using Volo.Abp;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Domain.Services;
using Volo.Abp.FeatureManagement;
using Volo.Abp.Features;

namespace VBuilding.Plans;

/// <summary>
/// Keeps the plan catalogue and ABP's feature store in step.
///
/// Only one direction matters: a plan is written down to a tenant, never read back up from one.
/// That way an exception granted to a single customer — an extra building while they migrate —
/// survives until someone re-applies the plan, and re-applying is an explicit act.
/// </summary>
public class PlanManager : DomainService
{
    private readonly IRepository<Plan, Guid> _planRepository;
    private readonly IRepository<TenantPlan, Guid> _tenantPlanRepository;
    private readonly IFeatureManager _featureManager;
    private readonly IFeatureDefinitionManager _featureDefinitionManager;

    public PlanManager(
        IRepository<Plan, Guid> planRepository,
        IRepository<TenantPlan, Guid> tenantPlanRepository,
        IFeatureManager featureManager,
        IFeatureDefinitionManager featureDefinitionManager)
    {
        _planRepository = planRepository;
        _tenantPlanRepository = tenantPlanRepository;
        _featureManager = featureManager;
        _featureDefinitionManager = featureDefinitionManager;
    }

    public async Task EnsureCodeIsFreeAsync(string code, Guid? excludedId)
    {
        var normalized = code.Trim().ToUpperInvariant();
        var taken = await _planRepository.AnyAsync(
            p => p.Code == normalized && (excludedId == null || p.Id != excludedId));

        if (taken)
            throw new BusinessException(VBuildingDomainErrorCodes.PlanCodeAlreadyExists)
                .WithData("Code", normalized);
    }

    /// <summary>
    /// Puts a workspace on a plan and writes that plan's values into the tenant's feature store.
    /// Safe to call again: the subscription row is updated in place rather than duplicated, so the
    /// tenant is never on two plans at once.
    /// </summary>
    public async Task<TenantPlan> AssignAsync(Guid tenantId, Guid planId, DateTime? expiresAt = null)
    {
        var plan = await _planRepository.GetAsync(planId);
        var subscription = await _tenantPlanRepository.FirstOrDefaultAsync(x => x.TenantId == tenantId);

        if (subscription is null)
        {
            subscription = new TenantPlan(GuidGenerator.Create(), tenantId, planId, Clock.Now, expiresAt);
            await _tenantPlanRepository.InsertAsync(subscription);
        }
        else
        {
            await _tenantPlanRepository.UpdateAsync(
                subscription.ChangeTo(planId, Clock.Now, expiresAt));
        }

        await ApplyAsync(tenantId, plan);
        return subscription;
    }

    /// <summary>
    /// Copies a plan onto a tenant, feature by feature.
    ///
    /// Features the plan does not mention are explicitly cleared rather than left alone. Without
    /// that, downgrading from pro to free would leave the old pro values behind and the customer
    /// would keep what they stopped paying for.
    /// </summary>
    public async Task ApplyAsync(Guid tenantId, Plan plan)
    {
        var providerKey = tenantId.ToString();

        foreach (var definition in await GetOwnFeaturesAsync())
        {
            await _featureManager.SetAsync(
                definition.Name,
                plan.FeatureValueOrNull(definition.Name),
                TenantFeatureValueProvider.ProviderName,
                providerKey,
                forceToSet: true);
        }
    }

    /// <summary>
    /// The plan a workspace is on right now, or null when it never had a subscription or the one
    /// it had has lapsed. Callers decide what "none" means; the expiry worker and the usage report
    /// both read it as "fall back to the default tier".
    /// </summary>
    public async Task<Plan?> GetCurrentPlanAsync(Guid tenantId)
    {
        var subscription = await _tenantPlanRepository.FirstOrDefaultAsync(x => x.TenantId == tenantId);

        if (subscription is null || !subscription.IsActiveAt(Clock.Now)) return null;

        return await _planRepository.FindAsync(subscription.PlanId);
    }

    public async Task<Plan?> GetDefaultPlanAsync() =>
        await _planRepository.FirstOrDefaultAsync(p => p.IsDefault && p.IsActive);

    // ---------------- helpers ----------------

    /// <summary>
    /// Only this project's own features. ABP's modules define their own, and a plan has no
    /// business clearing the identity module's settings on its way past.
    /// </summary>
    private async Task<List<FeatureDefinition>> GetOwnFeaturesAsync()
    {
        var all = await _featureDefinitionManager.GetAllAsync();

        return all
            .Where(f => f.Name.StartsWith(VBuildingFeatures.GroupName + ".", StringComparison.Ordinal))
            .ToList();
    }
}
