using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Entities.Events;
using Volo.Abp.EventBus;
using Volo.Abp.TenantManagement;

namespace VBuilding.Plans;

/// <summary>
/// Puts every new workspace on the default tier.
///
/// Tenants are created by ABP's own TenantAppService, which this project cannot edit, so the
/// assignment hangs off the entity-created event rather than off the creation call. That also
/// covers workspaces created by any other route — the seeder, a script, a future bulk import.
///
/// Nothing is written when no default tier exists, and that is safe rather than lax: the feature
/// definitions already default to the free plan, so a workspace without a subscription row is
/// limited, not unlimited.
/// </summary>
public class TenantCreatedPlanHandler :
    ILocalEventHandler<EntityCreatedEventData<Tenant>>,
    ITransientDependency
{
    private readonly PlanManager _planManager;

    public ILogger<TenantCreatedPlanHandler> Logger { get; set; }

    public TenantCreatedPlanHandler(PlanManager planManager)
    {
        _planManager = planManager;
        Logger = NullLogger<TenantCreatedPlanHandler>.Instance;
    }

    public async Task HandleEventAsync(EntityCreatedEventData<Tenant> eventData)
    {
        var tenantId = eventData.Entity.Id;
        var plan = await _planManager.GetDefaultPlanAsync();

        if (plan is null)
        {
            Logger.LogWarning(
                "No active default plan is configured, so workspace {TenantId} keeps the defined feature defaults.",
                tenantId);
            return;
        }

        await _planManager.AssignAsync(tenantId, plan.Id);
    }
}
