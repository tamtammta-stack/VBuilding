using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Cases;

/// <summary>
/// Nhóm vấn đề — lift, noise, water, corridor encroachment and so on.
///
/// The response commitment lives here rather than on the priority, because the specification
/// states it per issue: noise must be answered within 15 minutes, encroachment within 60. Each
/// building can therefore tune its own promises without a code change.
/// </summary>
public class IssueGroup : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    /// <summary>Localization keys of the built-in groups are this prefix followed by the code.</summary>
    public const string LocalizationPrefix = "IssueGroup:";

    public Guid? TenantId { get; set; }

    public string Code { get; private set; }
    public string Name { get; set; }

    /// <summary>Which kind of case this group belongs to; the create form filters on it.</summary>
    public CaseType CaseType { get; set; }

    /// <summary>Team the case is routed to unless management overrides it.</summary>
    public HandlingDepartment DefaultDepartment { get; set; }

    /// <summary>Minutes management has to acknowledge or verify a case in this group.</summary>
    public int SlaMinutes { get; set; }

    /// <summary>Priority proposed on creation; management may still change it.</summary>
    public CasePriority DefaultPriority { get; set; } = CasePriority.Normal;

    /// <summary>
    /// Marks groups that always mean danger to people or property (fire, entrapment, flooding),
    /// so the create form can offer emergency handling without the reporter having to know.
    /// </summary>
    public bool IsEmergencyByDefault { get; set; }

    public bool IsActive { get; set; } = true;

    /// <summary>Sort order in the picker; lower comes first.</summary>
    public int DisplayOrder { get; set; }

    private IssueGroup()
    {
    }

    public IssueGroup(Guid id, Guid? tenantId, string code, string name, CaseType caseType,
        HandlingDepartment defaultDepartment, int slaMinutes) : base(id)
    {
        TenantId = tenantId;
        Code = Check.NotNullOrWhiteSpace(code, nameof(code), VBuildingConsts.MaxLengths.Code).Trim().ToUpperInvariant();
        Name = Check.NotNullOrWhiteSpace(name, nameof(name), VBuildingConsts.MaxLengths.Name).Trim();
        CaseType = caseType;
        DefaultDepartment = defaultDepartment;
        SetSla(slaMinutes);
    }

    public IssueGroup SetSla(int minutes)
    {
        if (minutes < VBuildingConsts.Cases.MinSlaMinutes || minutes > VBuildingConsts.Cases.MaxSlaMinutes)
            throw new BusinessException(VBuildingDomainErrorCodes.InvalidSlaMinutes)
                .WithData("Min", VBuildingConsts.Cases.MinSlaMinutes)
                .WithData("Max", VBuildingConsts.Cases.MaxSlaMinutes);

        SlaMinutes = minutes;
        return this;
    }
}
