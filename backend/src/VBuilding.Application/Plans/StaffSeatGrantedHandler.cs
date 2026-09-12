using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Entities.Events;
using Volo.Abp.EventBus;
using Volo.Abp.Identity;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Plans;

/// <summary>
/// Enforces the plan's seat count wherever a seat is actually taken.
///
/// The check used to live only in the invitation-accept flow, which left the two routes a manager
/// is given by default — POST /api/identity/users and the role editor behind
/// PUT /api/identity/users/{id}/roles — with no ceiling at all, both of them offered as buttons on
/// the Users screen. A workspace sold three seats could open three hundred.
///
/// It hangs off the role grant rather than off user creation for two reasons. An account with no
/// role costs nothing, so creation is the wrong moment; and promoting an existing resident to
/// staff creates no user at all, which a creation hook would never see.
///
/// The host is exempt: an administrator working outside any workspace is not a customer, and the
/// same exemption already governs every other quota check.
/// </summary>
public class StaffSeatGrantedHandler :
    ILocalEventHandler<EntityCreatedEventData<IdentityUserRole>>,
    ITransientDependency
{
    private readonly StaffAccountQuota _staffAccounts;
    private readonly ICurrentTenant _currentTenant;

    public StaffSeatGrantedHandler(StaffAccountQuota staffAccounts, ICurrentTenant currentTenant)
    {
        _staffAccounts = staffAccounts;
        _currentTenant = currentTenant;
    }

    /// <summary>
    /// Runs after the role row has been written but before the unit of work commits, so refusing
    /// here rolls the grant back. Which accounts occupy a seat, and how one that is mid-grant is
    /// counted, are both <see cref="StaffAccountQuota"/>'s business — this only says when to ask.
    /// </summary>
    public async Task HandleEventAsync(EntityCreatedEventData<IdentityUserRole> eventData)
    {
        if (_currentTenant.Id is null) return;

        await _staffAccounts.CheckRoleGrantAsync(eventData.Entity.UserId, eventData.Entity.RoleId);
    }
}
