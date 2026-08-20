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
        // Lấy DbContext qua DI để ABP xử lý đúng tenant hiện tại (mỗi tenant có thể có database riêng).
        await _serviceProvider
            .GetRequiredService<VBuildingDbContext>()
            .Database
            .MigrateAsync();
    }
}
