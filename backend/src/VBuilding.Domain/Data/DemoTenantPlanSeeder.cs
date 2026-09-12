using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using VBuilding.Plans;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.TenantManagement;
using Volo.Abp.Uow;

namespace VBuilding.Data;

/// <summary>
/// Gives a workspace that predates the plan feature something to stand on.
///
/// Runs at host level, right after the catalogue is seeded, and only touches workspaces that have
/// no subscription row at all. Two reasons for that guard: a tier somebody chose or paid for must
/// never be overwritten by a migration run, and dropping an existing workspace to the free tier
/// would leave it holding more buildings than its own plan allows — a state nothing in the system
/// knows how to unwind.
///
/// On a fresh installation there are no tenants yet and this does nothing; the workspaces created
/// afterwards are put on the default tier by the tenant-created event handler in the application
/// layer.
/// </summary>
public class DemoTenantPlanSeeder : ITransientDependency
{
    /// <summary>The tier an already-running workspace is placed on. See the class remarks.</summary>
    private const string TargetPlanCode = "PRO";

    private readonly IRepository<Plan, Guid> _planRepository;
    private readonly IRepository<TenantPlan, Guid> _tenantPlanRepository;
    private readonly ITenantRepository _tenantRepository;
    private readonly PlanManager _planManager;
    private readonly IUnitOfWorkManager _unitOfWorkManager;

    public ILogger<DemoTenantPlanSeeder> Logger { get; set; }

    public DemoTenantPlanSeeder(
        IRepository<Plan, Guid> planRepository,
        IRepository<TenantPlan, Guid> tenantPlanRepository,
        ITenantRepository tenantRepository,
        PlanManager planManager,
        IUnitOfWorkManager unitOfWorkManager)
    {
        _planRepository = planRepository;
        _tenantPlanRepository = tenantPlanRepository;
        _tenantRepository = tenantRepository;
        _planManager = planManager;
        _unitOfWorkManager = unitOfWorkManager;
        Logger = NullLogger<DemoTenantPlanSeeder>.Instance;
    }

    public async Task SeedAsync()
    {
        // The catalogue was inserted moments ago in this same unit of work and EF Core has not
        // written it out yet, so the query below would not find it. Flushing rather than
        // completing keeps the whole seed run inside one transaction.
        var unitOfWork = _unitOfWorkManager.Current;
        if (unitOfWork is not null) await unitOfWork.SaveChangesAsync();

        var plan = await _planRepository.FirstOrDefaultAsync(p => p.Code == TargetPlanCode);
        if (plan is null) return;

        foreach (var tenant in await _tenantRepository.GetListAsync(includeDetails: false))
        {
            if (await _tenantPlanRepository.AnyAsync(x => x.TenantId == tenant.Id)) continue;

            await _planManager.AssignAsync(tenant.Id, plan.Id);
            Logger.LogInformation("Put workspace {Tenant} on plan {Code}", tenant.Name, plan.Code);
        }
    }
}
