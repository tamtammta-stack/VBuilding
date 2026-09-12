using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Volo.Abp.BackgroundWorkers;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.MultiTenancy;
using Volo.Abp.Threading;
using Volo.Abp.Timing;
using Volo.Abp.Uow;

namespace VBuilding.Plans;

/// <summary>
/// Puts lapsed workspaces back on the default tier.
///
/// Without this an expiry date is decoration. A plan's values are copied into ABP's feature store
/// when it is assigned, and nothing reads the date afterwards — so a subscription that ended in
/// March keeps every one of its features in December, and the operator's screen paints a red chip
/// beside a workspace that is still enjoying the tier it stopped paying for.
///
/// Daily rather than hourly on purpose: the granularity a subscription is sold at is a day, and a
/// workspace that keeps its old ceiling until tomorrow morning has cost nobody anything.
/// </summary>
public class ExpiredPlanWorker : AsyncPeriodicBackgroundWorkerBase
{
    private const int OneDayInMilliseconds = 24 * 60 * 60 * 1000;

    public ExpiredPlanWorker(AbpAsyncTimer timer, IServiceScopeFactory serviceScopeFactory)
        : base(timer, serviceScopeFactory)
    {
        Timer.Period = OneDayInMilliseconds;
    }

    protected override async Task DoWorkAsync(PeriodicBackgroundWorkerContext workerContext)
    {
        var provider = workerContext.ServiceProvider;

        // The worker gets a fresh scope with no ambient unit of work, so one is opened here: the
        // repositories below would otherwise have no DbContext to work in.
        using var uow = provider.GetRequiredService<IUnitOfWorkManager>().Begin();

        var planManager = provider.GetRequiredService<PlanManager>();
        var defaultPlan = await planManager.GetDefaultPlanAsync();

        if (defaultPlan is null)
        {
            // Nothing to fall back to. Leaving the tier in place is the lesser evil: clearing the
            // features instead would take a paying customer's workspace down over a misconfigured
            // catalogue, and the operator can fix the catalogue.
            Logger.LogWarning(
                "No active default plan is configured, so expired subscriptions were left as they are.");
            return;
        }

        foreach (var lapsed in await FindLapsedAsync(provider))
            await DowngradeAsync(provider, planManager, lapsed, defaultPlan);

        await uow.CompleteAsync();
    }

    // ---------------- helpers ----------------

    /// <summary>
    /// The subscriptions whose end date has passed. TenantPlan is host data with no tenant filter
    /// of its own, which is exactly what this needs: one sweep sees every workspace.
    /// </summary>
    private static async Task<List<TenantPlan>> FindLapsedAsync(IServiceProvider provider)
    {
        var repository = provider.GetRequiredService<IRepository<TenantPlan, Guid>>();
        var now = provider.GetRequiredService<IClock>().Now;

        return await repository.GetListAsync(x => x.ExpiresAt != null && x.ExpiresAt <= now);
    }

    /// <summary>
    /// Moves one workspace onto the default tier, which also clears the expiry — so the row stops
    /// matching the sweep and a restarted host does not downgrade the same customer twice.
    /// </summary>
    private async Task DowngradeAsync(IServiceProvider provider, PlanManager planManager,
        TenantPlan lapsed, Plan defaultPlan)
    {
        var currentTenant = provider.GetRequiredService<ICurrentTenant>();

        // A background worker runs outside every workspace. The assignment itself takes the id
        // explicitly, but anything it touches that is tenant-scoped has to resolve against the
        // workspace being downgraded rather than against nothing.
        using (currentTenant.Change(lapsed.TenantId))
        {
            await planManager.AssignAsync(lapsed.TenantId, defaultPlan.Id);
        }

        Logger.LogInformation(
            "Subscription of workspace {TenantId} expired on {ExpiresAt}; moved to plan {Code}.",
            lapsed.TenantId, lapsed.ExpiresAt, defaultPlan.Code);
    }
}
