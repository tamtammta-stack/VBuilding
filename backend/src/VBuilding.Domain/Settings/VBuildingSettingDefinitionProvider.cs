using VBuilding.Localization;
using Volo.Abp.Localization;
using Volo.Abp.Settings;

namespace VBuilding.Settings;

/// <summary>
/// Registers the UI preferences so ABP can store them per user, per tenant or globally.
/// Marked visible to clients so they also show up in ABP's application-configuration endpoint.
/// </summary>
public class VBuildingSettingDefinitionProvider : SettingDefinitionProvider
{
    public override void Define(ISettingDefinitionContext context)
    {
        context.Add(
            Create(VBuildingSettings.Ui.ThemeMode, VBuildingSettings.Defaults.ThemeMode, "Setting:ThemeMode"),
            Create(VBuildingSettings.Ui.AccentColor, VBuildingSettings.Defaults.AccentColor, "Setting:AccentColor"),
            Create(VBuildingSettings.Ui.Density, VBuildingSettings.Defaults.Density, "Setting:Density"),
            Create(VBuildingSettings.Ui.BorderRadius, VBuildingSettings.Defaults.BorderRadius, "Setting:BorderRadius"),
            Create(VBuildingSettings.Ui.FontSize, VBuildingSettings.Defaults.FontSize, "Setting:FontSize")
        );

        // Invitation settings hold an address and a policy value, not a user preference,
        // so they stay on the server and are not exposed to clients.
        context.Add(
            Create(VBuildingSettings.Invitations.ClientUrl, VBuildingSettings.Defaults.ClientUrl,
                "Setting:InvitationClientUrl", isVisibleToClients: false),
            Create(VBuildingSettings.Invitations.ValidDays, VBuildingSettings.Defaults.InvitationValidDays,
                "Setting:InvitationValidDays", isVisibleToClients: false)
        );
    }

    private static SettingDefinition Create(string name, string defaultValue, string displayNameKey,
        bool isVisibleToClients = true) =>
        new(name, defaultValue, LocalizableString.Create<VBuildingResource>(displayNameKey), isVisibleToClients: isVisibleToClients);
}
