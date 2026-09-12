namespace VBuilding.Features;

/// <summary>
/// Feature names — what a tenant's plan includes.
///
/// This is a different question from permissions and must not be confused with them. A permission
/// answers "may this person do X"; a feature answers "does this workspace's plan include X at all".
/// A manager keeps their permission to export reports when the workspace drops to the free plan;
/// the export simply stops being available to everyone, which is exactly what should happen.
///
/// The practical difference: features carry values, not just yes or no. "Three buildings" cannot
/// be expressed as a permission, and that is most of what separates a plan from the next one up.
/// </summary>
public static class VBuildingFeatures
{
    public const string GroupName = "VBuilding";

    /// <summary>
    /// Value that means "no ceiling". Chosen over a huge number so the intent survives being read
    /// in a database row, and over null because feature values are stored as strings anyway.
    /// </summary>
    public const string Unlimited = "-1";

    public const int UnlimitedValue = -1;

    /// <summary>
    /// The free tier, in one place.
    ///
    /// These are the numbers a check falls back to when the stored value is missing or corrupt.
    /// They must stay in step with the defaults declared in the definition provider and with what
    /// the seeder writes for the FREE plan — three copies of the same figures is two too many, so
    /// the other two read from here.
    /// </summary>
    public static class FreeTier
    {
        public const int MaxBuildings = 1;
        public const int MaxApartments = 50;
        public const int MaxStaffAccounts = 3;
        public const int MaxFileMegabytes = 5;
        public const int MaxAttachmentsPerCase = 3;

        /// <summary>How far back the related-history panel may look; see <see cref="History"/>.</summary>
        public const int HistoryMonths = 3;
    }

    /// <summary>How much of the building portfolio a workspace may hold.</summary>
    public static class Limits
    {
        public const string MaxBuildings = GroupName + ".Limits.MaxBuildings";
        public const string MaxApartments = GroupName + ".Limits.MaxApartments";

        /// <summary>Counts every account except residents; residents are the point of the product.</summary>
        public const string MaxStaffAccounts = GroupName + ".Limits.MaxStaffAccounts";
    }

    /// <summary>Whole modules a lower plan does without.</summary>
    public static class Modules
    {
        public const string Reports = GroupName + ".Modules.Reports";
        public const string ReportExport = GroupName + ".Modules.ReportExport";
        public const string Invitations = GroupName + ".Modules.Invitations";
        public const string ExcelImport = GroupName + ".Modules.ExcelImport";
    }

    /// <summary>Evidence upload, which is the cost driver behind the storage tiers.</summary>
    public static class Attachments
    {
        public const string MaxFileMegabytes = GroupName + ".Attachments.MaxFileMegabytes";
        public const string MaxPerCase = GroupName + ".Attachments.MaxPerCase";
    }

    /// <summary>
    /// How far back the workspace can look. The specification's related-history panel is the
    /// feature this pays for: seeing that the same complaint came up three times last year.
    /// </summary>
    public static class History
    {
        public const string RelatedWindowMonths = GroupName + ".History.RelatedWindowMonths";
    }
}
