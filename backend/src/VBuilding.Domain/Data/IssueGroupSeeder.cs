using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using VBuilding.Cases;
using VBuilding.Localization;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Guids;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Data;

/// <summary>
/// The issue catalogue a new workspace starts from, with the response commitments the
/// specification names. Runs before the demo building, because seeding that building also raises
/// its cases and a case cannot exist without a group to belong to.
/// </summary>
public class IssueGroupSeeder : ITransientDependency
{
    /// <summary>
    /// One row per example in the specification. The minutes are the promise, not a guess: noise
    /// has to be answered within a quarter of an hour because the neighbour cannot sleep, while a
    /// repair registration has a working day because nobody is waiting in the corridor for it.
    /// </summary>
    private sealed record IssueGroupDefinition(
        string Code,
        CaseType CaseType,
        HandlingDepartment Department,
        int SlaMinutes,
        bool IsEmergency);

    private static readonly IssueGroupDefinition[] Definitions =
    {
        new("NOISE", CaseType.Feedback, HandlingDepartment.Security, 15, false),
        new("CORRIDOR", CaseType.Feedback, HandlingDepartment.Security, 60, false),
        new("LIFT", CaseType.Incident, HandlingDepartment.Technical, 15, true),
        new("WATER", CaseType.Incident, HandlingDepartment.Technical, 30, false),
        new("POWER", CaseType.Incident, HandlingDepartment.Technical, 30, false),
        new("FIRE", CaseType.Incident, HandlingDepartment.Security, 5, true),
        new("CLEANING", CaseType.Feedback, HandlingDepartment.Cleaning, 120, false),
        new("REPAIR", CaseType.Request, HandlingDepartment.Management, 480, false),
        new("FREIGHT", CaseType.Request, HandlingDepartment.Management, 480, false),
        new("OTHER", CaseType.Feedback, HandlingDepartment.Management, 120, false)
    };

    private readonly IRepository<IssueGroup, Guid> _issueGroupRepository;
    private readonly IGuidGenerator _guidGenerator;
    private readonly ICurrentTenant _currentTenant;
    private readonly IStringLocalizer<VBuildingResource> _localizer;

    public ILogger<IssueGroupSeeder> Logger { get; set; }

    public IssueGroupSeeder(
        IRepository<IssueGroup, Guid> issueGroupRepository,
        IGuidGenerator guidGenerator,
        ICurrentTenant currentTenant,
        IStringLocalizer<VBuildingResource> localizer)
    {
        _issueGroupRepository = issueGroupRepository;
        _guidGenerator = guidGenerator;
        _currentTenant = currentTenant;
        _localizer = localizer;
        Logger = NullLogger<IssueGroupSeeder>.Instance;
    }

    public async Task SeedAsync()
    {
        if (await _issueGroupRepository.AnyAsync()) return;

        var order = 1;
        var groups = new List<IssueGroup>();

        foreach (var definition in Definitions)
        {
            groups.Add(Build(definition, order));
            order++;
        }

        await _issueGroupRepository.InsertManyAsync(groups, autoSave: true);
        Logger.LogInformation("Created {Count} issue groups", groups.Count);
    }

    // ---------------- helpers ----------------

    private IssueGroup Build(IssueGroupDefinition definition, int order) =>
        new(_guidGenerator.Create(), _currentTenant.Id, definition.Code,
            _localizer[IssueGroup.LocalizationPrefix + definition.Code], definition.CaseType,
            definition.Department, definition.SlaMinutes)
        {
            // A group that always means danger starts at the top priority, so the reporter does
            // not have to know that a trapped lift is more urgent than a dirty stairwell.
            DefaultPriority = definition.IsEmergency ? CasePriority.Urgent : CasePriority.Normal,
            IsEmergencyByDefault = definition.IsEmergency,
            DisplayOrder = order
        };
}
