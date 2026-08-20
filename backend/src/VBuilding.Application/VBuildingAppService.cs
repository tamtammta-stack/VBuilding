using VBuilding.Localization;
using Volo.Abp.Application.Services;

namespace VBuilding;

/// <summary>Base class cho mọi AppService: gắn sẵn localization resource của dự án.</summary>
public abstract class VBuildingAppService : ApplicationService
{
    protected VBuildingAppService()
    {
        LocalizationResource = typeof(VBuildingResource);
        ObjectMapperContext = typeof(VBuildingApplicationModule);
    }
}
