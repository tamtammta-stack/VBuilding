using VBuilding.Localization;
using Volo.Abp.Application.Services;

namespace VBuilding;

/// <summary>Base class for every app service; wires up the project's localization resource.</summary>
public abstract class VBuildingAppService : ApplicationService
{
    protected VBuildingAppService()
    {
        LocalizationResource = typeof(VBuildingResource);
        ObjectMapperContext = typeof(VBuildingApplicationModule);
    }
}
