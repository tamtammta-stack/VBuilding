using Volo.Abp.Identity;
using Volo.Abp.ObjectExtending;
using Volo.Abp.Threading;

namespace VBuilding;

/// <summary>
/// Extra fields added to entities that belong to the ABP modules. ABP stores them in the
/// ExtraProperties column of the module's own table, so no schema change is needed, and it
/// carries them all the way through to the DTOs the client receives.
/// </summary>
public static class VBuildingModuleExtensionConfigurator
{
    private static readonly OneTimeRunner OneTimeRunner = new();

    public static void Configure()
    {
        OneTimeRunner.Run(() =>
        {
            ObjectExtensionManager.Instance
                .Modules()
                .ConfigureIdentity(identity =>
                {
                    identity.ConfigureUser(user =>
                    {
                        // ABP's Identity module does not track sign-ins on the user record, but the
                        // user list needs a "last login" column, so the auth endpoint stamps it here.
                        user.AddOrUpdateProperty<DateTime?>(VBuildingUserExtensions.LastLoginTime);
                    });
                });
        });
    }
}

public static class VBuildingUserExtensions
{
    public const string LastLoginTime = "LastLoginTime";
}
