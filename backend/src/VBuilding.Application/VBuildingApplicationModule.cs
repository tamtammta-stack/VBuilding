using Microsoft.Extensions.DependencyInjection;
using VBuilding.Plans;
using Volo.Abp;
using Volo.Abp.Account;
using Volo.Abp.AutoMapper;
using Volo.Abp.BackgroundWorkers;
using Volo.Abp.BlobStoring.FileSystem;
using Volo.Abp.FeatureManagement;
using Volo.Abp.Identity;
using Volo.Abp.Modularity;
using Volo.Abp.PermissionManagement;
using Volo.Abp.SettingManagement;
using Volo.Abp.TenantManagement;

namespace VBuilding;

[DependsOn(
    typeof(VBuildingDomainModule),
    typeof(AbpAutoMapperModule),
    typeof(AbpAccountApplicationModule),
    typeof(AbpIdentityApplicationModule),
    typeof(AbpPermissionManagementApplicationModule),
    typeof(AbpTenantManagementApplicationModule),
    typeof(AbpFeatureManagementApplicationModule),
    typeof(AbpSettingManagementApplicationModule),
    // Case attachments are stored as blobs; the container itself is configured by the host,
    // because where the bytes land is a deployment decision, not an application one.
    typeof(AbpBlobStoringFileSystemModule),
    // A subscription that has lapsed has to actually lose its tier; ExpiredPlanWorker does that.
    typeof(AbpBackgroundWorkersModule)
)]
public class VBuildingApplicationModule : AbpModule
{
    public override void ConfigureServices(ServiceConfigurationContext context)
    {
        context.Services.AddAutoMapperObjectMapper<VBuildingApplicationModule>();

        Configure<AbpAutoMapperOptions>(options =>
        {
            options.AddMaps<VBuildingApplicationModule>(validate: true);
        });
    }

    public override async Task OnApplicationInitializationAsync(
        ApplicationInitializationContext context)
    {
        await context.AddBackgroundWorkerAsync<ExpiredPlanWorker>();
    }
}
