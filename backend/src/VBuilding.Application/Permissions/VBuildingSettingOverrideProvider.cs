using Volo.Abp.Account.Settings;
using Volo.Abp.Settings;

namespace VBuilding.Settings;

/// <summary>
/// Tightens the defaults of settings that come from ABP modules.
/// Self-registration is off: accounts are created by a manager, never by the public,
/// otherwise anyone reaching the API could create a host account.
/// </summary>
public class VBuildingSettingOverrideProvider : SettingDefinitionProvider
{
    public override void Define(ISettingDefinitionContext context)
    {
        var selfRegistration = context.GetOrNull(AccountSettingNames.IsSelfRegistrationEnabled);
        if (selfRegistration is not null)
        {
            selfRegistration.DefaultValue = "false";
        }
    }
}
