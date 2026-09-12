using Volo.Abp.Domain.Entities.Auditing;

namespace VBuilding.Plans;

/// <summary>
/// Which plan a workspace is on, and until when.
///
/// Kept as its own record rather than a column on the tenant so an expiry date and a history of
/// upgrades have somewhere to live. The row is the billing decision; the feature values ABP
/// resolves against are written from it whenever it changes.
///
/// Its own file rather than sitting beside <see cref="Plan"/>: the catalogue and the subscription
/// are two aggregates that change for two different reasons — one when the operator repackages
/// what is sold, the other when a customer buys, renews or lapses.
/// </summary>
public class TenantPlan : FullAuditedAggregateRoot<Guid>
{
    public Guid TenantId { get; private set; }
    public Guid PlanId { get; private set; }

    public DateTime StartsAt { get; private set; }

    /// <summary>Null for an open-ended subscription. Past this date the workspace falls back to the default plan.</summary>
    public DateTime? ExpiresAt { get; set; }

    public string? Note { get; set; }

    private TenantPlan()
    {
    }

    public TenantPlan(Guid id, Guid tenantId, Guid planId, DateTime startsAt, DateTime? expiresAt = null)
        : base(id)
    {
        TenantId = tenantId;
        PlanId = planId;
        StartsAt = startsAt;
        ExpiresAt = expiresAt;
    }

    public bool IsActiveAt(DateTime moment) =>
        StartsAt <= moment && (ExpiresAt is null || ExpiresAt > moment);

    /// <summary>Moves the workspace to another tier from now on.</summary>
    public TenantPlan ChangeTo(Guid planId, DateTime at, DateTime? expiresAt)
    {
        PlanId = planId;
        StartsAt = at;
        ExpiresAt = expiresAt;
        return this;
    }
}
