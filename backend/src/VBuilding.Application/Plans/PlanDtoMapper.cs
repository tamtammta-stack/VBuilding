using VBuilding.Plans.Dtos;

namespace VBuilding.Plans;

/// <summary>
/// Turns the plan aggregates into the shapes the subscription screens read. Kept out of the app
/// service because both the catalogue list and the assignment list need the same mapping, and
/// neither of them is where the reader should have to look for it.
/// </summary>
public static class PlanDtoMapper
{
    public static PlanDto ToDto(Plan plan, int tenantCount) =>
        new()
        {
            Id = plan.Id,
            Code = plan.Code,
            Name = plan.Name,
            Description = plan.Description,
            MonthlyPrice = plan.MonthlyPrice,
            DisplayOrder = plan.DisplayOrder,
            IsDefault = plan.IsDefault,
            IsActive = plan.IsActive,
            TenantCount = tenantCount,
            Features = plan.Features
                .OrderBy(f => f.Name, StringComparer.Ordinal)
                .Select(f => new PlanFeatureDto { Name = f.Name, Value = f.Value })
                .ToList()
        };

    /// <summary>
    /// <paramref name="plan"/> may be null when the tier it points at was soft-deleted; the row is
    /// still shown, because hiding a subscription would hide the customer it belongs to.
    /// </summary>
    public static TenantPlanDto ToDto(TenantPlan subscription, Plan? plan, string? tenantName, DateTime now) =>
        new()
        {
            Id = subscription.Id,
            TenantId = subscription.TenantId,
            TenantName = tenantName,
            PlanId = subscription.PlanId,
            PlanCode = plan?.Code ?? string.Empty,
            PlanName = plan?.Name ?? string.Empty,
            StartsAt = subscription.StartsAt,
            ExpiresAt = subscription.ExpiresAt,
            Note = subscription.Note,
            IsExpired = subscription.ExpiresAt is { } expiresAt && expiresAt <= now
        };
}
