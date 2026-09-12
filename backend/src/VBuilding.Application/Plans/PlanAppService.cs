using Microsoft.AspNetCore.Authorization;
using VBuilding.Permissions;
using VBuilding.Plans.Dtos;
using Volo.Abp;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.TenantManagement;

namespace VBuilding.Plans;

/// <summary>
/// The subscription catalogue and who is on it.
///
/// Everything but <see cref="GetMyUsageAsync"/> is the operator's side of the product: the tiers
/// are host data and every permission on them — reads included — says so. The usage report is the
/// customer's side and deliberately needs nothing beyond the plain Plans permission, because a
/// workspace administrator who cannot see their own ceiling only finds out about it when a create
/// fails.
/// </summary>
[Authorize(VBuildingPermissions.Plans.Default)]
public class PlanAppService : VBuildingAppService
{
    private readonly IRepository<Plan, Guid> _planRepository;
    private readonly IRepository<TenantPlan, Guid> _tenantPlanRepository;
    private readonly ITenantRepository _tenantRepository;
    private readonly PlanManager _planManager;
    private readonly PlanUsageReader _usageReader;

    public PlanAppService(
        IRepository<Plan, Guid> planRepository,
        IRepository<TenantPlan, Guid> tenantPlanRepository,
        ITenantRepository tenantRepository,
        PlanManager planManager,
        PlanUsageReader usageReader)
    {
        _planRepository = planRepository;
        _tenantPlanRepository = tenantPlanRepository;
        _tenantRepository = tenantRepository;
        _planManager = planManager;
        _usageReader = usageReader;
    }

    /// <summary>
    /// The whole catalogue in pricing-table order. There are a handful of tiers, so no paging.
    ///
    /// Host-only through ViewCatalogue: the parent permission is granted to a manager in every
    /// tenant, and this answer carries what the operator sells, at what price, and how many
    /// customers are on each tier.
    /// </summary>
    [Authorize(VBuildingPermissions.Plans.ViewCatalogue)]
    public async Task<ListResultDto<PlanDto>> GetListAsync()
    {
        var plans = await _planRepository.GetListAsync();
        var counts = await CountTenantsByPlanAsync();

        var items = plans
            .OrderBy(p => p.DisplayOrder).ThenBy(p => p.Code, StringComparer.Ordinal)
            .Select(p => PlanDtoMapper.ToDto(p, counts.TryGetValue(p.Id, out var count) ? count : 0))
            .ToList();

        return new ListResultDto<PlanDto>(items);
    }

    [Authorize(VBuildingPermissions.Plans.ViewCatalogue)]
    public async Task<PlanDto> GetAsync(Guid id)
    {
        var plan = await _planRepository.GetAsync(id);
        return PlanDtoMapper.ToDto(plan, await CountTenantsAsync(id));
    }

    [Authorize(VBuildingPermissions.Plans.Create)]
    public async Task<PlanDto> CreateAsync(CreateUpdatePlanDto input)
    {
        await _planManager.EnsureCodeIsFreeAsync(input.Code, excludedId: null);

        // Assembled complete before it is stored, so the tier and its feature rows are written in
        // one insert rather than an insert followed by an update of a row that was never right.
        var plan = new Plan(GuidGenerator.Create(), input.Code, input.Name, input.MonthlyPrice);
        ApplyDetails(plan, input);
        ReplaceFeatures(plan, input.Features);

        await _planRepository.InsertAsync(plan, autoSave: true);
        await ClearOtherDefaultsAsync(plan);

        return PlanDtoMapper.ToDto(plan, tenantCount: 0);
    }

    [Authorize(VBuildingPermissions.Plans.Edit)]
    public async Task<PlanDto> UpdateAsync(Guid id, CreateUpdatePlanDto input)
    {
        var plan = await _planRepository.GetAsync(id);

        // Code is identity — subscriptions, the seeder and exported reports all look a tier up by
        // it — so the value in the input is ignored on purpose once the plan exists.
        ApplyDetails(plan, input);
        ReplaceFeatures(plan, input.Features);

        await _planRepository.UpdateAsync(plan, autoSave: true);
        await ClearOtherDefaultsAsync(plan);
        await ReapplyToSubscribersAsync(plan);

        return PlanDtoMapper.ToDto(plan, await CountTenantsAsync(id));
    }

    [Authorize(VBuildingPermissions.Plans.Delete)]
    public async Task DeleteAsync(Guid id)
    {
        var plan = await _planRepository.GetAsync(id);

        // A tier somebody is on stays: the subscription row is the record of what that customer
        // was sold, and removing the tier would leave it pointing at nothing. Deactivate instead.
        if (await _tenantPlanRepository.AnyAsync(x => x.PlanId == id))
            throw new BusinessException(VBuildingDomainErrorCodes.PlanInUse);

        // Removing the fallback would leave the next new workspace with no tier at all.
        if (plan.IsDefault)
            throw new BusinessException(VBuildingDomainErrorCodes.CannotDeleteDefaultPlan);

        await _planRepository.DeleteAsync(plan);
    }

    /// <summary>Every workspace and the tier it is on — the operator's subscription list.</summary>
    [Authorize(VBuildingPermissions.Plans.Assign)]
    public async Task<ListResultDto<TenantPlanDto>> GetSubscriptionsAsync()
    {
        var subscriptions = await _tenantPlanRepository.GetListAsync();
        var plans = (await _planRepository.GetListAsync()).ToDictionary(p => p.Id);
        var tenantNames = await GetTenantNamesAsync();
        var now = Clock.Now;

        var items = subscriptions
            .Select(s => PlanDtoMapper.ToDto(
                s, plans.GetValueOrDefault(s.PlanId), tenantNames.GetValueOrDefault(s.TenantId), now))
            .OrderBy(s => s.TenantName)
            .ToList();

        return new ListResultDto<TenantPlanDto>(items);
    }

    [Authorize(VBuildingPermissions.Plans.Assign)]
    public async Task<TenantPlanDto> AssignAsync(AssignPlanDto input)
    {
        var subscription = await _planManager.AssignAsync(input.TenantId, input.PlanId, input.ExpiresAt);

        // Set after the manager returns rather than saved again: the row is already tracked by the
        // ambient unit of work, and a second write would try to update a row not yet inserted.
        subscription.Note = input.Note?.Trim();

        var plan = await _planRepository.GetAsync(input.PlanId);
        var tenant = await _tenantRepository.FindAsync(input.TenantId);

        return PlanDtoMapper.ToDto(subscription, plan, tenant?.Name, Clock.Now);
    }

    /// <summary>
    /// What the caller's own workspace has used against what its tier allows. Host callers get an
    /// empty report; see <see cref="PlanUsageReader"/>.
    /// </summary>
    public async Task<PlanUsageDto> GetMyUsageAsync() => await _usageReader.ReadAsync();

    // ---------------- helpers ----------------

    private static void ApplyDetails(Plan plan, CreateUpdatePlanDto input)
    {
        plan.Name = input.Name.Trim();
        plan.Description = input.Description?.Trim();
        plan.MonthlyPrice = input.MonthlyPrice;
        plan.DisplayOrder = input.DisplayOrder;
        plan.IsDefault = input.IsDefault;
        plan.IsActive = input.IsActive;
    }

    /// <summary>
    /// The submitted list is the whole tier, so a feature left out is removed rather than kept.
    /// PlanManager.ApplyAsync clears whatever the plan does not mention, and the two have to agree
    /// on what "does not mention" means or an edit would leave a stale value behind on the tenant.
    /// </summary>
    private void ReplaceFeatures(Plan plan, List<PlanFeatureDto> features)
    {
        var submitted = features.Select(f => f.Name).ToHashSet(StringComparer.Ordinal);

        foreach (var stale in plan.Features.Where(f => !submitted.Contains(f.Name)).ToList())
            plan.Features.Remove(stale);

        foreach (var feature in features)
            plan.SetFeature(GuidGenerator.Create(), feature.Name, feature.Value);
    }

    /// <summary>
    /// Exactly one tier may be the fallback. PlanManager.GetDefaultPlanAsync picks it with a
    /// FirstOrDefault, so a second default would make the tier a new workspace lands on a matter
    /// of row order.
    /// </summary>
    private async Task ClearOtherDefaultsAsync(Plan plan)
    {
        if (!plan.IsDefault) return;

        var others = await _planRepository.GetListAsync(p => p.IsDefault && p.Id != plan.Id);
        if (others.Count == 0) return;

        others.ForEach(p => p.IsDefault = false);
        await _planRepository.UpdateManyAsync(others, autoSave: true);
    }

    /// <summary>
    /// Writes the edited tier onto every workspace already on it.
    ///
    /// Without this an edit would change the price list and nothing else: the values a workspace
    /// resolves against were copied into its feature store when the tier was assigned, so raising
    /// what "pro" includes would reach new customers only. Support exceptions granted to one
    /// workspace are overwritten here, which is the accepted cost of re-applying a tier.
    /// </summary>
    private async Task ReapplyToSubscribersAsync(Plan plan)
    {
        foreach (var subscription in await _tenantPlanRepository.GetListAsync(x => x.PlanId == plan.Id))
            await _planManager.ApplyAsync(subscription.TenantId, plan);
    }

    private async Task<int> CountTenantsAsync(Guid planId) =>
        await _tenantPlanRepository.CountAsync(x => x.PlanId == planId);

    private async Task<Dictionary<Guid, int>> CountTenantsByPlanAsync()
    {
        var subscriptions = await _tenantPlanRepository.GetQueryableAsync();

        var counts = await AsyncExecuter.ToListAsync(
            subscriptions.GroupBy(x => x.PlanId)
                .Select(g => new { PlanId = g.Key, Count = g.Count() }));

        return counts.ToDictionary(x => x.PlanId, x => x.Count);
    }

    private async Task<Dictionary<Guid, string>> GetTenantNamesAsync()
    {
        var tenants = await _tenantRepository.GetListAsync(includeDetails: false);
        return tenants.ToDictionary(t => t.Id, t => t.Name);
    }
}
