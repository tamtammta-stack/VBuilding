using VBuilding.EntityFrameworkCore;
using Volo.Abp.Autofac;
using Volo.Abp.Modularity;

namespace VBuilding.DbMigrator;

[DependsOn(
    typeof(AbpAutofacModule),
    typeof(VBuildingEntityFrameworkCoreModule),
    typeof(VBuildingApplicationModule)
)]
public class VBuildingDbMigratorModule : AbpModule
{
}
