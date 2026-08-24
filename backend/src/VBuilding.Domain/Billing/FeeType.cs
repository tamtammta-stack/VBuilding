using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Billing;

/// <summary>How the amount of a fee line is worked out for an apartment.</summary>
public enum FeeCalculation
{
    /// <summary>One fixed amount per apartment.</summary>
    Fixed = 0,

    /// <summary>Unit price multiplied by the apartment area.</summary>
    PerSquareMeter = 1,

    /// <summary>Unit price multiplied by the number of registered vehicles.</summary>
    PerVehicle = 2,

    /// <summary>Unit price multiplied by the number of active residents.</summary>
    PerResident = 3
}

/// <summary>A billable service: management fee, parking, water, and so on.</summary>
public class FeeType : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }

    public string Code { get; private set; }
    public string Name { get; private set; }
    public FeeCalculation Calculation { get; set; } = FeeCalculation.Fixed;
    public decimal UnitPrice { get; set; }

    /// <summary>Free text shown on the invoice line, e.g. "VND/m²/month".</summary>
    public string? Unit { get; set; }

    public bool IsActive { get; set; } = true;
    public string? Note { get; set; }

    private FeeType()
    {
    }

    public FeeType(Guid id, Guid? tenantId, string code, string name,
        FeeCalculation calculation, decimal unitPrice) : base(id)
    {
        TenantId = tenantId;
        Calculation = calculation;
        UnitPrice = unitPrice;
        SetCode(code);
        SetName(name);
    }

    public FeeType SetCode(string code)
    {
        Code = Check.NotNullOrWhiteSpace(code, nameof(code), VBuildingConsts.MaxLengths.Code)
            .Trim().ToUpperInvariant();
        return this;
    }

    public FeeType SetName(string name)
    {
        Name = Check.NotNullOrWhiteSpace(name, nameof(name), VBuildingConsts.MaxLengths.Name).Trim();
        return this;
    }
}
