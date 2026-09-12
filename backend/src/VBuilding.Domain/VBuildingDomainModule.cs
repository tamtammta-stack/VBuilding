using Microsoft.Extensions.DependencyInjection;
using VBuilding.Localization;
using Volo.Abp.Emailing;
using Volo.Abp.FeatureManagement;
using Volo.Abp.Identity;
using Volo.Abp.Localization;
using Volo.Abp.Localization.ExceptionHandling;
using Volo.Abp.Modularity;
using Volo.Abp.Timing;
using Volo.Abp.MultiTenancy;
using Volo.Abp.PermissionManagement.Identity;
using Volo.Abp.SettingManagement;
using Volo.Abp.TenantManagement;
using Volo.Abp.VirtualFileSystem;

namespace VBuilding;

[DependsOn(
    typeof(AbpIdentityDomainModule),
    typeof(AbpPermissionManagementDomainIdentityModule),
    typeof(AbpTenantManagementDomainModule),
    typeof(AbpFeatureManagementDomainModule),
    typeof(AbpSettingManagementDomainModule),
    typeof(AbpEmailingModule)
)]
public class VBuildingDomainModule : AbpModule
{
    public override void PreConfigureServices(ServiceConfigurationContext context)
    {
        // Extension properties have to be registered before the modules build their DTO mappings.
        VBuildingModuleExtensionConfigurator.Configure();
    }

    public override void ConfigureServices(ServiceConfigurationContext context)
    {
        Configure<AbpMultiTenancyOptions>(options =>
        {
            options.IsEnabled = true;
        });

        // Audit timestamps must be UTC like the rest of the domain, otherwise SLA
        // and resolution-time calculations drift by the server's time zone offset.
        Configure<AbpClockOptions>(options =>
        {
            options.Kind = DateTimeKind.Utc;
        });

        Configure<AbpVirtualFileSystemOptions>(options =>
        {
            options.FileSets.AddEmbedded<VBuildingDomainModule>("VBuilding");
        });

        Configure<AbpLocalizationOptions>(options =>
        {
            options.Resources
                .Add<VBuildingResource>("en")
                .AddVirtualJson("/Localization/VBuilding");

            options.DefaultResourceType = typeof(VBuildingResource);

            options.Languages.Add(new LanguageInfo("vi", "vi", "Tiếng Việt"));
            options.Languages.Add(new LanguageInfo("en", "en", "English"));
        });

        // Let ABP translate business error codes (BusinessException) into user-facing messages.
        Configure<AbpExceptionLocalizationOptions>(options =>
        {
            options.MapCodeNamespace("VBuilding", typeof(VBuildingResource));
        });
    }
}
