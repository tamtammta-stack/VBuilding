using VBuilding.Buildings;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Domain.Services;

namespace VBuilding.Residents;

/// <summary>
/// Rules around residents: one primary contact per apartment,
/// and the apartment status always reflects how many people actually live there.
/// </summary>
public class ResidentManager : DomainService
{
    private readonly IRepository<Resident, Guid> _residentRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;

    public ResidentManager(
        IRepository<Resident, Guid> residentRepository,
        IRepository<Apartment, Guid> apartmentRepository)
    {
        _residentRepository = residentRepository;
        _apartmentRepository = apartmentRepository;
    }

    public Resident Create(Guid apartmentId, string fullName, ResidentType type) =>
        new(GuidGenerator.Create(), CurrentTenant.Id, apartmentId, fullName, type);

    /// <summary>Sets the primary-contact flag and clears it on everyone else in the same apartment.</summary>
    public async Task SetPrimaryContactAsync(Resident resident, bool isPrimary)
    {
        resident.SetPrimaryContact(isPrimary);
        if (!isPrimary) return;

        var others = await _residentRepository.GetListAsync(r =>
            r.ApartmentId == resident.ApartmentId && r.Id != resident.Id && r.IsPrimaryContact);

        if (others.Count == 0) return;

        others.ForEach(r => r.SetPrimaryContact(false));
        await _residentRepository.UpdateManyAsync(others);
    }

    /// <summary>Refreshes the apartment status after a resident is added, edited, deleted or moved.</summary>
    public async Task SyncApartmentStatusAsync(Guid apartmentId)
    {
        var apartment = await _apartmentRepository.FindAsync(apartmentId);
        if (apartment is null) return;

        var actives = await _residentRepository.GetListAsync(r => r.ApartmentId == apartmentId && r.IsActive);

        apartment.SyncStatus(
            hasActiveResident: actives.Count > 0,
            hasTenantResident: actives.Any(r => r.Type == ResidentType.Tenant));

        await _apartmentRepository.UpdateAsync(apartment);
    }
}
