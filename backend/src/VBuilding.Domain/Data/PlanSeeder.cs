using System.Globalization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using VBuilding.Features;
using VBuilding.Plans;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Guids;

namespace VBuilding.Data;

/// <summary>
/// Creates the three tiers the product is sold as. Runs at host level, once, before any tenant
/// exists — a workspace created later is put on the default tier by the tenant creation flow.
///
/// Existing plans are left alone on re-run: once a customer is on "pro", changing what pro means
/// is a commercial decision, not something a seeder should do behind everyone's back.
/// </summary>
public class PlanSeeder : ITransientDependency
{
    private const string Unlimited = VBuildingFeatures.Unlimited;

    /// <summary>
    /// The catalogue. Values are strings because that is how ABP stores feature values;
    /// "-1" means no ceiling and "true"/"false" a switch.
    ///
    /// FREE reads its numbers from <see cref="VBuildingFeatures.FreeTier"/> instead of repeating
    /// them: the same figures are the declared feature defaults and the fallback a quota check
    /// applies, and three hand-kept copies would eventually disagree.
    /// </summary>
    private static readonly (string Code, string Name, decimal Price, bool IsDefault, int Order,
        (string Feature, string Value)[] Features)[] Catalogue =
    {
        ("FREE", "Free", 0m, true, 1, new[]
        {
            (VBuildingFeatures.Limits.MaxBuildings, Number(VBuildingFeatures.FreeTier.MaxBuildings)),
            (VBuildingFeatures.Limits.MaxApartments, Number(VBuildingFeatures.FreeTier.MaxApartments)),
            (VBuildingFeatures.Limits.MaxStaffAccounts,
                Number(VBuildingFeatures.FreeTier.MaxStaffAccounts)),
            (VBuildingFeatures.Modules.Reports, "false"),
            (VBuildingFeatures.Modules.ReportExport, "false"),
            (VBuildingFeatures.Modules.Invitations, "false"),
            (VBuildingFeatures.Modules.ExcelImport, "false"),
            (VBuildingFeatures.Attachments.MaxFileMegabytes,
                Number(VBuildingFeatures.FreeTier.MaxFileMegabytes)),
            (VBuildingFeatures.Attachments.MaxPerCase,
                Number(VBuildingFeatures.FreeTier.MaxAttachmentsPerCase)),
            (VBuildingFeatures.History.RelatedWindowMonths,
                Number(VBuildingFeatures.FreeTier.HistoryMonths))
        }),

        ("PRO", "Pro", 1_990_000m, false, 2, new[]
        {
            (VBuildingFeatures.Limits.MaxBuildings, "5"),
            (VBuildingFeatures.Limits.MaxApartments, "1000"),
            (VBuildingFeatures.Limits.MaxStaffAccounts, "25"),
            (VBuildingFeatures.Modules.Reports, "true"),
            (VBuildingFeatures.Modules.ReportExport, "true"),
            (VBuildingFeatures.Modules.Invitations, "true"),
            (VBuildingFeatures.Modules.ExcelImport, "true"),
            (VBuildingFeatures.Attachments.MaxFileMegabytes, "25"),
            (VBuildingFeatures.Attachments.MaxPerCase, "10"),
            (VBuildingFeatures.History.RelatedWindowMonths, "12")
        }),

        ("MAX", "Max", 4_990_000m, false, 3, new[]
        {
            (VBuildingFeatures.Limits.MaxBuildings, Unlimited),
            (VBuildingFeatures.Limits.MaxApartments, Unlimited),
            (VBuildingFeatures.Limits.MaxStaffAccounts, Unlimited),
            (VBuildingFeatures.Modules.Reports, "true"),
            (VBuildingFeatures.Modules.ReportExport, "true"),
            (VBuildingFeatures.Modules.Invitations, "true"),
            (VBuildingFeatures.Modules.ExcelImport, "true"),
            (VBuildingFeatures.Attachments.MaxFileMegabytes, "100"),
            (VBuildingFeatures.Attachments.MaxPerCase, "20"),
            (VBuildingFeatures.History.RelatedWindowMonths, "24")
        })
    };

    private readonly IRepository<Plan, Guid> _planRepository;
    private readonly IGuidGenerator _guidGenerator;

    public ILogger<PlanSeeder> Logger { get; set; }

    public PlanSeeder(IRepository<Plan, Guid> planRepository, IGuidGenerator guidGenerator)
    {
        _planRepository = planRepository;
        _guidGenerator = guidGenerator;
        Logger = NullLogger<PlanSeeder>.Instance;
    }

    public async Task SeedAsync()
    {
        foreach (var (code, name, price, isDefault, order, features) in Catalogue)
        {
            if (await _planRepository.AnyAsync(p => p.Code == code)) continue;

            var plan = new Plan(_guidGenerator.Create(), code, name, price)
            {
                IsDefault = isDefault,
                DisplayOrder = order
            };

            foreach (var (feature, value) in features)
                plan.SetFeature(_guidGenerator.Create(), feature, value);

            await _planRepository.InsertAsync(plan);
            Logger.LogInformation("Created plan {Code}", code);
        }
    }

    // ---------------- helpers ----------------

    /// <summary>
    /// A numeric feature value as ABP stores it. Invariant on purpose: a feature value is data, and
    /// the culture of whoever happens to run the seeder must not reach it.
    /// </summary>
    private static string Number(int value) => value.ToString(CultureInfo.InvariantCulture);
}
