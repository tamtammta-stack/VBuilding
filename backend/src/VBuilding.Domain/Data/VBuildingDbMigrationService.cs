using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Volo.Abp.Data;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Identity;
using Volo.Abp.MultiTenancy;
using Volo.Abp.TenantManagement;

namespace VBuilding.Data;

/// <summary>
/// Chạy migration cho database chính rồi tới từng tenant có connection string riêng,
/// sau đó seed dữ liệu tương ứng.
/// </summary>
public class VBuildingDbMigrationService : ITransientDependency
{
    private readonly IDataSeeder _dataSeeder;
    private readonly IVBuildingDbSchemaMigrator _dbSchemaMigrator;
    private readonly ITenantRepository _tenantRepository;
    private readonly ICurrentTenant _currentTenant;

    public ILogger<VBuildingDbMigrationService> Logger { get; set; }

    public VBuildingDbMigrationService(
        IDataSeeder dataSeeder,
        IVBuildingDbSchemaMigrator dbSchemaMigrator,
        ITenantRepository tenantRepository,
        ICurrentTenant currentTenant)
    {
        _dataSeeder = dataSeeder;
        _dbSchemaMigrator = dbSchemaMigrator;
        _tenantRepository = tenantRepository;
        _currentTenant = currentTenant;
        Logger = NullLogger<VBuildingDbMigrationService>.Instance;
    }

    public async Task MigrateAsync()
    {
        Logger.LogInformation("Bắt đầu migrate database...");

        await MigrateDatabaseSchemaAsync();
        await SeedDataAsync();

        var tenants = await _tenantRepository.GetListAsync(includeDetails: true);
        foreach (var tenant in tenants)
        {
            using (_currentTenant.Change(tenant.Id))
            {
                if (tenant.ConnectionStrings.Any())
                    await MigrateDatabaseSchemaAsync(tenant);

                await SeedDataAsync(tenant);
            }
        }

        Logger.LogInformation("Migrate và seed dữ liệu hoàn tất.");
    }

    private async Task MigrateDatabaseSchemaAsync(Tenant? tenant = null)
    {
        Logger.LogInformation("Migrating schema cho {Target}...", tenant?.Name ?? "host");
        await _dbSchemaMigrator.MigrateAsync();
    }

    private async Task SeedDataAsync(Tenant? tenant = null)
    {
        Logger.LogInformation("Seed dữ liệu cho {Target}...", tenant?.Name ?? "host");

        await _dataSeeder.SeedAsync(new DataSeedContext(tenant?.Id)
            .WithProperty(IdentityDataSeedContributor.AdminEmailPropertyName, VBuildingConsts.AdminEmailDefaultValue)
            .WithProperty(IdentityDataSeedContributor.AdminPasswordPropertyName, VBuildingConsts.AdminPasswordDefaultValue));
    }
}
