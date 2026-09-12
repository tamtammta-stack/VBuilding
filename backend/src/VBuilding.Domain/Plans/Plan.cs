using Volo.Abp;
using Volo.Abp.Domain.Entities;
using Volo.Abp.Domain.Entities.Auditing;

namespace VBuilding.Plans;

/// <summary>
/// A subscription tier — free, pro, max.
///
/// Deliberately not multi-tenant: plans are the catalogue the host sells, so they live once and
/// every workspace points at one of them. Raising the ceiling of "pro" is then a single edit that
/// reaches every pro customer, which is the whole reason this exists instead of setting features
/// on each tenant by hand.
///
/// The plan is a template, not the source of truth at runtime. Assigning it copies its values
/// into ABP's feature store for that tenant, and IFeatureChecker is what every check reads — so
/// a support agent can still grant one customer an exception without inventing a tier for them.
/// </summary>
public class Plan : FullAuditedAggregateRoot<Guid>
{
    public string Code { get; private set; }
    public string Name { get; set; }
    public string? Description { get; set; }

    /// <summary>Monthly price in dong. Zero for the free tier; display only, nothing bills on it.</summary>
    public decimal MonthlyPrice { get; set; }

    /// <summary>Order in the pricing table; lower comes first.</summary>
    public int DisplayOrder { get; set; }

    /// <summary>The tier a workspace lands on when nobody has chosen one.</summary>
    public bool IsDefault { get; set; }

    /// <summary>Retired plans stay for the customers already on them but cannot be picked again.</summary>
    public bool IsActive { get; set; } = true;

    public ICollection<PlanFeature> Features { get; private set; } = new List<PlanFeature>();

    private Plan()
    {
    }

    public Plan(Guid id, string code, string name, decimal monthlyPrice = 0) : base(id)
    {
        Code = Check.NotNullOrWhiteSpace(code, nameof(code), VBuildingConsts.MaxLengths.Code)
            .Trim().ToUpperInvariant();
        Name = Check.NotNullOrWhiteSpace(name, nameof(name), VBuildingConsts.MaxLengths.Name).Trim();
        MonthlyPrice = monthlyPrice;
    }

    /// <summary>
    /// Sets what one feature is worth on this plan. Values are strings because that is how ABP
    /// stores them; "-1" means unlimited and "true"/"false" a switch.
    /// </summary>
    public Plan SetFeature(Guid featureId, string name, string value)
    {
        var existing = Features.FirstOrDefault(f => f.Name == name);

        if (existing is not null)
        {
            existing.SetValue(value);
            return this;
        }

        Features.Add(new PlanFeature(featureId, Id, name, value));
        return this;
    }

    public string? FeatureValueOrNull(string name) =>
        Features.FirstOrDefault(f => f.Name == name)?.Value;
}

/// <summary>One feature value belonging to a plan; part of the Plan aggregate.</summary>
public class PlanFeature : Entity<Guid>
{
    public Guid PlanId { get; private set; }
    public string Name { get; private set; }
    public string Value { get; private set; }

    private PlanFeature()
    {
    }

    public PlanFeature(Guid id, Guid planId, string name, string value) : base(id)
    {
        PlanId = planId;
        Name = Check.NotNullOrWhiteSpace(name, nameof(name), VBuildingConsts.MaxLengths.Name);
        SetValue(value);
    }

    public void SetValue(string value) =>
        Value = Check.NotNullOrWhiteSpace(value, nameof(value), VBuildingConsts.MaxLengths.Code);
}
