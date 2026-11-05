using System.ComponentModel.DataAnnotations;
using VBuilding.Cases;
using Volo.Abp.Application.Dtos;

namespace VBuilding.Cases.Dtos;

public class IssueGroupDto : EntityDto<Guid>
{
    public string Code { get; set; } = default!;
    public string Name { get; set; } = default!;
    public CaseType CaseType { get; set; }
    public HandlingDepartment DefaultDepartment { get; set; }
    public int SlaMinutes { get; set; }
    public CasePriority DefaultPriority { get; set; }
    public bool IsEmergencyByDefault { get; set; }
    public bool IsActive { get; set; }
    public int DisplayOrder { get; set; }

    /// <summary>How many cases already point at this group; a group in use cannot be deleted.</summary>
    public int CaseCount { get; set; }
}

/// <summary>
/// What the create-case form needs. The SLA and the emergency flag travel with it so the form can
/// tell the reporter what the promise is before they submit, without a second round trip.
/// </summary>
public class IssueGroupLookupDto : EntityDto<Guid>
{
    public string Code { get; set; } = default!;
    public string Name { get; set; } = default!;
    public CaseType CaseType { get; set; }

    /// <summary>The picker groups by this, so a reporter finds "lift" under Technical without knowing the catalogue.</summary>
    public HandlingDepartment DefaultDepartment { get; set; }

    public int SlaMinutes { get; set; }
    public bool IsEmergencyByDefault { get; set; }
}

public class GetIssueGroupListInput : PagedAndSortedResultRequestDto
{
    public CaseType? CaseType { get; set; }
    public bool? IsActive { get; set; }

    /// <summary>Search by code or name.</summary>
    public string? Filter { get; set; }
}

public class CreateUpdateIssueGroupDto
{
    [Required, StringLength(VBuildingConsts.MaxLengths.Code)]
    public string Code { get; set; } = default!;

    [Required, StringLength(VBuildingConsts.MaxLengths.Name)]
    public string Name { get; set; } = default!;

    [Required] public CaseType CaseType { get; set; }
    [Required] public HandlingDepartment DefaultDepartment { get; set; }

    [Range(VBuildingConsts.Cases.MinSlaMinutes, VBuildingConsts.Cases.MaxSlaMinutes)]
    public int SlaMinutes { get; set; }

    public CasePriority DefaultPriority { get; set; } = CasePriority.Normal;
    public bool IsEmergencyByDefault { get; set; }
    public bool IsActive { get; set; } = true;
    public int DisplayOrder { get; set; }
}
