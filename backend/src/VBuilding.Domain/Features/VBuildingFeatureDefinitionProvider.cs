using System.Globalization;
using VBuilding.Localization;
using Volo.Abp.Features;
using Volo.Abp.Localization;
using Volo.Abp.Validation.StringValues;

namespace VBuilding.Features;

/// <summary>
/// Declares what a plan can switch on and how far it can go.
///
/// The defaults below are the free plan on purpose: a workspace with no plan assigned yet — a
/// brand new tenant, or one whose subscription record is missing — falls back to the smallest
/// tier rather than to unlimited. Failing closed is the only safe direction here.
///
/// The figures come from <see cref="VBuildingFeatures.FreeTier"/> rather than being typed out
/// again, so the defaults, the seeded FREE plan and the fallback a quota check applies cannot
/// drift apart one edit at a time.
/// </summary>
public class VBuildingFeatureDefinitionProvider : FeatureDefinitionProvider
{
    public override void Define(IFeatureDefinitionContext context)
    {
        var group = context.AddGroup(VBuildingFeatures.GroupName, L("Feature:VBuilding"));

        DefineLimits(group);
        DefineModules(group);
        DefineAttachments(group);
        DefineHistory(group);
    }

    private static void DefineLimits(FeatureGroupDefinition group)
    {
        Number(group, VBuildingFeatures.Limits.MaxBuildings,
            Free(VBuildingFeatures.FreeTier.MaxBuildings), "Feature:MaxBuildings");
        Number(group, VBuildingFeatures.Limits.MaxApartments,
            Free(VBuildingFeatures.FreeTier.MaxApartments), "Feature:MaxApartments");
        Number(group, VBuildingFeatures.Limits.MaxStaffAccounts,
            Free(VBuildingFeatures.FreeTier.MaxStaffAccounts), "Feature:MaxStaffAccounts");
    }

    private static void DefineModules(FeatureGroupDefinition group)
    {
        var reports = Toggle(group, VBuildingFeatures.Modules.Reports, false, "Feature:Reports");

        // Nested under reports, so switching the parent off takes the export with it — ABP does
        // not cascade by itself, but the settings screen groups them and the checks read both.
        Toggle(reports, VBuildingFeatures.Modules.ReportExport, false, "Feature:ReportExport");

        Toggle(group, VBuildingFeatures.Modules.Invitations, false, "Feature:Invitations");
        Toggle(group, VBuildingFeatures.Modules.ExcelImport, false, "Feature:ExcelImport");
    }

    private static void DefineAttachments(FeatureGroupDefinition group)
    {
        Number(group, VBuildingFeatures.Attachments.MaxFileMegabytes,
            Free(VBuildingFeatures.FreeTier.MaxFileMegabytes), "Feature:MaxFileMegabytes");
        Number(group, VBuildingFeatures.Attachments.MaxPerCase,
            Free(VBuildingFeatures.FreeTier.MaxAttachmentsPerCase), "Feature:MaxAttachmentsPerCase");
    }

    private static void DefineHistory(FeatureGroupDefinition group)
    {
        Number(group, VBuildingFeatures.History.RelatedWindowMonths,
            Free(VBuildingFeatures.FreeTier.HistoryMonths), "Feature:RelatedWindowMonths");
    }

    // ---------------- helpers ----------------

    /// <summary>
    /// A free-tier figure as ABP stores it. Invariant on purpose: a feature value is data, and the
    /// culture of whoever happens to boot the host must not reach it.
    /// </summary>
    private static string Free(int value) => value.ToString(CultureInfo.InvariantCulture);

    /// <summary>
    /// A numeric feature. Declared as free text with a numeric validator rather than as a
    /// bounded number, because <see cref="VBuildingFeatures.Unlimited"/> is -1 and a range
    /// validator would reject it.
    /// </summary>
    private static FeatureDefinition Number(FeatureGroupDefinition group, string name,
        string defaultValue, string displayNameKey) =>
        group.AddFeature(name, defaultValue, L(displayNameKey), valueType: new FreeTextStringValueType(
            new NumericValueValidator(VBuildingFeatures.UnlimitedValue, int.MaxValue)));

    private static FeatureDefinition Toggle(FeatureGroupDefinition group, string name,
        bool defaultValue, string displayNameKey) =>
        group.AddFeature(name, defaultValue.ToString().ToLowerInvariant(), L(displayNameKey),
            valueType: new ToggleStringValueType());

    private static FeatureDefinition Toggle(FeatureDefinition parent, string name,
        bool defaultValue, string displayNameKey) =>
        parent.CreateChild(name, defaultValue.ToString().ToLowerInvariant(), L(displayNameKey),
            valueType: new ToggleStringValueType());

    private static LocalizableString L(string name) => LocalizableString.Create<VBuildingResource>(name);
}
