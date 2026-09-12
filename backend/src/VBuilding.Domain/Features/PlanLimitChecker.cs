using Volo.Abp;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Features;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Features;

/// <summary>
/// Reads the current workspace's plan limits and refuses what it does not cover.
///
/// One place on purpose. A quota check scattered across app services is a quota that gets
/// forgotten in the next endpoint somebody adds, and "how many buildings does free allow" is
/// then answered differently in three files.
///
/// The host is exempt: an administrator working outside any tenant is not a customer, and
/// blocking them would make the system unadministrable the moment a limit was misconfigured.
/// </summary>
public class PlanLimitChecker : ITransientDependency
{
    private readonly IFeatureChecker _featureChecker;
    private readonly ICurrentTenant _currentTenant;

    public PlanLimitChecker(IFeatureChecker featureChecker, ICurrentTenant currentTenant)
    {
        _featureChecker = featureChecker;
        _currentTenant = currentTenant;
    }

    /// <summary>
    /// Refuses to go past a numeric limit.
    ///
    /// <paramref name="currentCount"/> is what exists now, so the caller passes the count from
    /// before the insert and this allows exactly that many. Call it before creating, not after.
    /// </summary>
    /// <param name="fallback">
    /// The free-tier figure, used when the stored value is unreadable. See
    /// <see cref="GetLimitAsync"/> for why this may not default to "no ceiling".
    /// </param>
    public async Task CheckLimitAsync(string featureName, long currentCount, string resourceKey,
        long fallback)
    {
        var limit = await GetLimitAsync(featureName, fallback);

        if (limit is null || currentCount < limit) return;

        throw new BusinessException(VBuildingDomainErrorCodes.FeatureLimitReached)
            .WithData("Resource", resourceKey)
            .WithData("Limit", limit.Value);
    }

    /// <summary>Refuses an action the plan does not include at all.</summary>
    public async Task CheckEnabledAsync(string featureName, string moduleKey)
    {
        // Goes through IsEnabledAsync rather than the raw checker so the host exemption applies
        // here too. Asking the feature checker directly would hand the host the defined defaults,
        // which are the free tier, and lock the administrator out of reports and imports.
        if (await IsEnabledAsync(featureName)) return;

        throw new BusinessException(VBuildingDomainErrorCodes.FeatureNotAvailable)
            .WithData("Module", moduleKey);
    }

    /// <summary>
    /// The ceiling for a numeric feature, or null when there is none — either because the plan
    /// says unlimited or because there is no tenant to limit.
    /// </summary>
    /// <param name="fallback">
    /// Applied when the stored value is missing or not a number. It must be the free-tier figure,
    /// never null: null means "no ceiling", so a corrupt row would silently upgrade the workspace
    /// to unlimited. A quota is the one thing that has to fail closed.
    /// </param>
    public async Task<long?> GetLimitAsync(string featureName, long fallback)
    {
        if (_currentTenant.Id is null) return null;

        var value = await _featureChecker.GetOrNullAsync(featureName);
        if (!long.TryParse(value, out var parsed)) return fallback;

        return parsed == VBuildingFeatures.UnlimitedValue ? null : parsed;
    }

    /// <summary>
    /// A numeric feature that configures behaviour rather than refusing it — attachment
    /// megabytes, retention months.
    /// </summary>
    /// <param name="fallback">Used outside a tenant, or when the stored value is not a number.</param>
    /// <param name="unlimitedAs">
    /// What "-1" should mean here. These values end up in arithmetic — `AddMonths` throws on
    /// int.MaxValue — so each caller says how big "unlimited" is allowed to get.
    /// </param>
    public async Task<int> GetValueAsync(string featureName, int fallback, int unlimitedAs)
    {
        if (_currentTenant.Id is null) return unlimitedAs;

        var value = await _featureChecker.GetOrNullAsync(featureName);
        if (!int.TryParse(value, out var parsed)) return fallback;

        return parsed == VBuildingFeatures.UnlimitedValue ? unlimitedAs : parsed;
    }

    public async Task<bool> IsEnabledAsync(string featureName) =>
        _currentTenant.Id is null || await _featureChecker.IsEnabledAsync(featureName);
}
