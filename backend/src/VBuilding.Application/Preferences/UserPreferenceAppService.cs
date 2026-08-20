using Microsoft.AspNetCore.Authorization;
using VBuilding.Preferences.Dtos;
using VBuilding.Settings;
using Volo.Abp.SettingManagement;

namespace VBuilding.Preferences;

/// <summary>
/// Reads and writes the UI preferences of the current user.
/// Anyone signed in may change their own look, so no extra permission is required.
/// </summary>
[Authorize]
public class UserPreferenceAppService : VBuildingAppService
{
    private readonly ISettingManager _settingManager;

    public UserPreferenceAppService(ISettingManager settingManager) => _settingManager = settingManager;

    public async Task<UserPreferenceDto> GetAsync() => new()
    {
        ThemeMode = await GetValueAsync(VBuildingSettings.Ui.ThemeMode, VBuildingSettings.Defaults.ThemeMode),
        AccentColor = await GetValueAsync(VBuildingSettings.Ui.AccentColor, VBuildingSettings.Defaults.AccentColor),
        Density = await GetValueAsync(VBuildingSettings.Ui.Density, VBuildingSettings.Defaults.Density),
        BorderRadius = await GetIntAsync(VBuildingSettings.Ui.BorderRadius, VBuildingSettings.Defaults.BorderRadius),
        FontSize = await GetIntAsync(VBuildingSettings.Ui.FontSize, VBuildingSettings.Defaults.FontSize)
    };

    public async Task<UserPreferenceDto> UpdateAsync(UserPreferenceDto input)
    {
        await _settingManager.SetForCurrentUserAsync(VBuildingSettings.Ui.ThemeMode, input.ThemeMode);
        await _settingManager.SetForCurrentUserAsync(VBuildingSettings.Ui.AccentColor, input.AccentColor);
        await _settingManager.SetForCurrentUserAsync(VBuildingSettings.Ui.Density, input.Density);
        await _settingManager.SetForCurrentUserAsync(VBuildingSettings.Ui.BorderRadius, input.BorderRadius.ToString());
        await _settingManager.SetForCurrentUserAsync(VBuildingSettings.Ui.FontSize, input.FontSize.ToString());

        return await GetAsync();
    }

    /// <summary>Restores the tenant/global defaults by clearing the user-level values.</summary>
    public async Task<UserPreferenceDto> ResetAsync()
    {
        foreach (var name in new[]
                 {
                     VBuildingSettings.Ui.ThemeMode, VBuildingSettings.Ui.AccentColor,
                     VBuildingSettings.Ui.Density, VBuildingSettings.Ui.BorderRadius,
                     VBuildingSettings.Ui.FontSize
                 })
        {
            await _settingManager.SetForCurrentUserAsync(name, null);
        }

        return await GetAsync();
    }

    private async Task<string> GetValueAsync(string name, string fallback) =>
        await SettingProvider.GetOrNullAsync(name) ?? fallback;

    private async Task<int> GetIntAsync(string name, string fallback) =>
        int.TryParse(await GetValueAsync(name, fallback), out var value) ? value : int.Parse(fallback);
}
