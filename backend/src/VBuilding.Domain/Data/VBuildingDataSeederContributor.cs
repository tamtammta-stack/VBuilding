using Volo.Abp.Data;
using Volo.Abp.DependencyInjection;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Data;

/// <summary>
/// Entry point ABP calls once for the host and once per tenant. It owns nothing but the order the
/// seeders run in; each step is safe to run repeatedly, because existing records are skipped.
/// </summary>
public class VBuildingDataSeederContributor : IDataSeedContributor, ITransientDependency
{
    private readonly PlanSeeder _planSeeder;
    private readonly DemoTenantPlanSeeder _demoTenantPlanSeeder;
    private readonly RoleSeeder _roleSeeder;
    private readonly FeeTypeSeeder _feeTypeSeeder;
    private readonly IssueGroupSeeder _issueGroupSeeder;
    private readonly DemoBuildingSeeder _demoBuildingSeeder;
    private readonly ICurrentTenant _currentTenant;

    public VBuildingDataSeederContributor(
        PlanSeeder planSeeder,
        DemoTenantPlanSeeder demoTenantPlanSeeder,
        RoleSeeder roleSeeder,
        FeeTypeSeeder feeTypeSeeder,
        IssueGroupSeeder issueGroupSeeder,
        DemoBuildingSeeder demoBuildingSeeder,
        ICurrentTenant currentTenant)
    {
        _planSeeder = planSeeder;
        _demoTenantPlanSeeder = demoTenantPlanSeeder;
        _roleSeeder = roleSeeder;
        _feeTypeSeeder = feeTypeSeeder;
        _issueGroupSeeder = issueGroupSeeder;
        _demoBuildingSeeder = demoBuildingSeeder;
        _currentTenant = currentTenant;
    }

    public async Task SeedAsync(DataSeedContext context)
    {
        // The plan catalogue is the host's, not a workspace's: it is sold once and pointed at by
        // every tenant, so it is seeded outside the per-tenant block and only when there is no
        // tenant in context. It also has to exist before any workspace can be put on a tier.
        if (context.TenantId is null)
        {
            await _planSeeder.SeedAsync();
            await _demoTenantPlanSeeder.SeedAsync();
        }

        using (_currentTenant.Change(context.TenantId))
        {
            await _roleSeeder.SeedAsync();
            // Fee types and issue groups must both exist before the demo building, because
            // seeding that building also creates its invoices and its cases.
            await _feeTypeSeeder.SeedAsync();
            await _issueGroupSeeder.SeedAsync();
            await _demoBuildingSeeder.SeedAsync();
        }
    }
}
