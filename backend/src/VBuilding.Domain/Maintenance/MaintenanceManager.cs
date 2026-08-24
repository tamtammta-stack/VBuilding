using VBuilding.Buildings;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Domain.Services;

namespace VBuilding.Maintenance;

/// <summary>Creates tickets with a running number and keeps SLA deadlines consistent.</summary>
public class MaintenanceManager : DomainService
{
    private readonly IRepository<MaintenanceRequest, Guid> _requestRepository;

    public MaintenanceManager(IRepository<MaintenanceRequest, Guid> requestRepository)
        => _requestRepository = requestRepository;

    public async Task<MaintenanceRequest> CreateAsync(Building building, string title,
        MaintenanceCategory category, MaintenancePriority priority)
    {
        var code = await NextCodeAsync(building);

        return new MaintenanceRequest(GuidGenerator.Create(), CurrentTenant.Id, building.Id,
            code, title, category, priority, DateTime.UtcNow);
    }

    /// <summary>
    /// Sequence per building and month, e.g. MT-BLOCKA-2608-004.
    /// The next number continues from the highest suffix already used, so deleting a
    /// ticket never makes the generator hand out a code that is still in use.
    /// </summary>
    private async Task<string> NextCodeAsync(Building building)
    {
        var now = DateTime.UtcNow;
        var prefix = $"MT-{building.Code}-{now:yyMM}-";

        var existing = await _requestRepository.GetListAsync(r =>
            r.BuildingId == building.Id && r.Code.StartsWith(prefix));

        var lastNumber = existing
            .Select(r => int.TryParse(r.Code[prefix.Length..], out var value) ? value : 0)
            .DefaultIfEmpty(0)
            .Max();

        return $"{prefix}{lastNumber + 1:000}";
    }
}
