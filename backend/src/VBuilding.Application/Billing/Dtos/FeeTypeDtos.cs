using System.ComponentModel.DataAnnotations;
using VBuilding.Billing;
using Volo.Abp.Application.Dtos;

namespace VBuilding.Billing.Dtos;

public class FeeTypeDto : EntityDto<Guid>
{
    public string Code { get; set; } = default!;
    public string Name { get; set; } = default!;
    public FeeCalculation Calculation { get; set; }
    public decimal UnitPrice { get; set; }
    public string? Unit { get; set; }
    public bool IsActive { get; set; }
    public string? Note { get; set; }

    /// <summary>How many invoice lines already reference this fee; blocks deletion when > 0.</summary>
    public int UsageCount { get; set; }
}

public class CreateUpdateFeeTypeDto
{
    [Required, StringLength(VBuildingConsts.MaxLengths.Code)]
    public string Code { get; set; } = default!;

    [Required, StringLength(VBuildingConsts.MaxLengths.Name)]
    public string Name { get; set; } = default!;

    public FeeCalculation Calculation { get; set; } = FeeCalculation.Fixed;

    [Range(0, 999_999_999)]
    public decimal UnitPrice { get; set; }

    [StringLength(VBuildingConsts.MaxLengths.Code)]
    public string? Unit { get; set; }

    public bool IsActive { get; set; } = true;

    [StringLength(VBuildingConsts.MaxLengths.Note)]
    public string? Note { get; set; }
}
