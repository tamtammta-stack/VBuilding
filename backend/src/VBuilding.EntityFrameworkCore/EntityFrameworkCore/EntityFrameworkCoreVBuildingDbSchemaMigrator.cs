using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using VBuilding.Data;
using Volo.Abp.DependencyInjection;

namespace VBuilding.EntityFrameworkCore;

public class EntityFrameworkCoreVBuildingDbSchemaMigrator : IVBuildingDbSchemaMigrator, ITransientDependency
{
    private readonly IServiceProvider _serviceProvider;

    public EntityFrameworkCoreVBuildingDbSchemaMigrator(IServiceProvider serviceProvider)
        => _serviceProvider = serviceProvider;

    public async Task MigrateAsync()
    {
        // Resolve the DbContext through DI so ABP targets the current tenant (each tenant may have its own database).
        await _serviceProvider
            .GetRequiredService<VBuildingDbContext>()
            .Database
            .MigrateAsync();
    }
}
