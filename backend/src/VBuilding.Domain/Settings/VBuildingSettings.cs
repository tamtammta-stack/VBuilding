namespace VBuilding.Settings;

/// <summary>
/// Setting names stored per user through ABP's setting system.
/// Values live in the AbpSettings table with provider "U", so a user keeps the
/// same look on every machine they sign in from.
/// </summary>
public static class VBuildingSettings
{
    private const string Prefix = "VBuilding.Ui.";

    public static class Ui
    {
        /// <summary>light | dark | system</summary>
        public const string ThemeMode = Prefix + "ThemeMode";

        /// <summary>Hex colour used as the MUI primary colour, e.g. #1565c0.</summary>
        public const string AccentColor = Prefix + "AccentColor";

        /// <summary>comfortable | compact</summary>
        public const string Density = Prefix + "Density";

        /// <summary>Corner radius in pixels (0-24).</summary>
        public const string BorderRadius = Prefix + "BorderRadius";

        /// <summary>Base font size in pixels (12-18).</summary>
        public const string FontSize = Prefix + "FontSize";
    }

    public static class Invitations
    {
        /// <summary>
        /// Base address of the admin web app. Invitation links are built from it, so it has to be
        /// the URL the recipient can actually open — not the API address.
        /// </summary>
        public const string ClientUrl = "VBuilding.Invitations.ClientUrl";

        /// <summary>How many days an invitation link stays valid.</summary>
        public const string ValidDays = "VBuilding.Invitations.ValidDays";
    }

    public static class Defaults
    {
        public const string ThemeMode = "system";
        public const string AccentColor = "#12b3a8";
        public const string Density = "comfortable";
        public const string BorderRadius = "14";
        public const string FontSize = "14";

        public const string ClientUrl = "http://localhost:5173";
        public const string InvitationValidDays = "7";
    }
}
