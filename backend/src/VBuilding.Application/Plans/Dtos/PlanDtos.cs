using System.ComponentModel.DataAnnotations;
using Volo.Abp.Application.Dtos;

namespace VBuilding.Plans.Dtos;

/// <summary>One tier of the catalogue, as the pricing screen shows it.</summary>
public class PlanDto : EntityDto<Guid>
{
    public string Code { get; set; } = default!;
    public string Name { get; set; } = default!;
    public string? Description { get; set; }
    public decimal MonthlyPrice { get; set; }
    public int DisplayOrder { get; set; }
    public bool IsDefault { get; set; }
    public bool IsActive { get; set; }

    public List<PlanFeatureDto> Features { get; set; } = new();

    /// <summary>How many workspaces are on this tier; a tier in use cannot be removed.</summary>
    public int TenantCount { get; set; }
}

/// <summary>
/// One feature value of a plan. The value is a string because that is how ABP stores feature
/// values: "-1" means unlimited and "true"/"false" a switch.
/// </summary>
public class PlanFeatureDto
{
    [Required, StringLength(VBuildingConsts.MaxLengths.Name)]
    public string Name { get; set; } = default!;

    [Required, StringLength(VBuildingConsts.MaxLengths.Code)]
    public string Value { get; set; } = default!;
}

/// <summary>
/// What the operator submits when creating or editing a tier. <see cref="Features"/> is the whole
/// truth about the tier: a feature left out of the list is dropped from the plan.
/// </summary>
public class CreateUpdatePlanDto
{
    [Required, StringLength(VBuildingConsts.MaxLengths.Code)]
    public string Code { get; set; } = default!;

    [Required, StringLength(VBuildingConsts.MaxLengths.Name)]
    public string Name { get; set; } = default!;

    [StringLength(VBuildingConsts.MaxLengths.Note)]
    public string? Description { get; set; }

    [Range(0, double.MaxValue)]
    public decimal MonthlyPrice { get; set; }

    public int DisplayOrder { get; set; }
    public bool IsDefault { get; set; }
    public bool IsActive { get; set; } = true;

    public List<PlanFeatureDto> Features { get; set; } = new();
}

/// <summary>Which workspace is on which tier, and until when.</summary>
public class TenantPlanDto : EntityDto<Guid>
{
    public Guid TenantId { get; set; }
    public string? TenantName { get; set; }
    public Guid PlanId { get; set; }
    public string PlanCode { get; set; } = default!;
    public string PlanName { get; set; } = default!;
    public DateTime StartsAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public string? Note { get; set; }

    /// <summary>Computed on the server so every client agrees on when "expired" starts.</summary>
    public bool IsExpired { get; set; }
}

public class AssignPlanDto
{
    [Required] public Guid TenantId { get; set; }
    [Required] public Guid PlanId { get; set; }

    /// <summary>Null for an open-ended subscription.</summary>
    public DateTime? ExpiresAt { get; set; }

    [StringLength(VBuildingConsts.MaxLengths.Note)]
    public string? Note { get; set; }
}

/// <summary>
/// How close the caller's own workspace is to its ceilings. Read by every workspace
/// administrator, not only by the operator, which is why it sits behind the plain
/// <c>Plans</c> permission and carries nothing about other customers.
/// </summary>
public class PlanUsageDto
{
    public Guid? PlanId { get; set; }
    public string? PlanCode { get; set; }
    public string? PlanName { get; set; }
    public DateTime? ExpiresAt { get; set; }

    public List<PlanQuotaDto> Quotas { get; set; } = new();
    public List<PlanModuleDto> Modules { get; set; } = new();
}

public class PlanQuotaDto
{
    /// <summary>Feature name, so the client can label the row from its own dictionary.</summary>
    public string Feature { get; set; } = default!;

    public long Used { get; set; }

    /// <summary>Null means no ceiling — either the tier says unlimited or there is no tier.</summary>
    public long? Limit { get; set; }
}

public class PlanModuleDto
{
    public string Feature { get; set; } = default!;
    public bool Enabled { get; set; }
}
