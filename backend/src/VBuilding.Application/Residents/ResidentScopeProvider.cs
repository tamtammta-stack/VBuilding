using Microsoft.AspNetCore.Authorization;
using Volo.Abp.Authorization;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Users;

namespace VBuilding.Residents;

/// <summary>
/// Answers the two questions every resident-facing list has to ask: is the caller staff, and
/// if not, which apartments may they see? Invoices, maintenance tickets and apartments all
/// narrow their queries the same way, so the rule lives here instead of in three app services.
/// </summary>
public class ResidentScopeProvider : ITransientDependency
{
    private readonly IAuthorizationService _authorizationService;
    private readonly ICurrentUser _currentUser;
    private readonly IRepository<Resident, Guid> _residentRepository;

    public ResidentScopeProvider(
        IAuthorizationService authorizationService,
        ICurrentUser currentUser,
        IRepository<Resident, Guid> residentRepository)
    {
        _authorizationService = authorizationService;
        _currentUser = currentUser;
        _residentRepository = residentRepository;
    }

    /// <summary>
    /// True as soon as one of the given permissions is granted. Each module decides which of its
    /// permissions marks a caller as staff, which is why the list is passed in rather than fixed here.
    /// </summary>
    public async Task<bool> IsStaffAsync(params string[] staffPermissions)
    {
        foreach (var permission in staffPermissions)
        {
            if (await _authorizationService.IsGrantedAsync(permission))
                return true;
        }

        return false;
    }

    /// <summary>
    /// Apartments the signed-in user is registered in. Materialised on purpose: the result is
    /// tiny and callers embed it in an expression tree that EF Core has to translate.
    /// </summary>
    public async Task<IReadOnlyList<Guid>> GetCallerApartmentIdsAsync()
    {
        var userId = _currentUser.Id;

        // Without this an anonymous caller would match every resident whose UserId is null and
        // inherit their apartments. The endpoints are all [Authorize]d, so it is defence in depth.
        if (userId is null) return Array.Empty<Guid>();

        var residents = await _residentRepository.GetListAsync(r => r.UserId == userId);

        return residents.Select(r => r.ApartmentId).Distinct().ToList();
    }
}
