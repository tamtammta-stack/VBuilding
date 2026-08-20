using Volo.Abp;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Domain.Services;

namespace VBuilding.Buildings;

/// <summary>
/// Holds business rules that do not belong to a single entity:
/// apartment and floor codes must be unique within a building.
/// </summary>
public class ApartmentManager : DomainService
{
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Floor, Guid> _floorRepository;

    public ApartmentManager(
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Floor, Guid> floorRepository)
    {
        _apartmentRepository = apartmentRepository;
        _floorRepository = floorRepository;
    }

    public async Task<Floor> CreateFloorAsync(Guid buildingId, string name, int level)
    {
        if (await _floorRepository.AnyAsync(f => f.BuildingId == buildingId && f.Level == level))
            throw new BusinessException(VBuildingDomainErrorCodes.FloorLevelAlreadyExists)
                .WithData("0", level);

        return new Floor(GuidGenerator.Create(), CurrentTenant.Id, buildingId, name, level);
    }

    public async Task<Apartment> CreateApartmentAsync(Floor floor, string code,
        decimal area, int bedroomCount, ApartmentStatus status)
    {
        var normalized = code.Trim().ToUpperInvariant();
        await CheckCodeAsync(floor.BuildingId, normalized);

        return new Apartment(GuidGenerator.Create(), CurrentTenant.Id, floor.BuildingId, floor.Id,
            normalized, area, bedroomCount, status);
    }

    public async Task ChangeCodeAsync(Apartment apartment, string code)
    {
        var normalized = code.Trim().ToUpperInvariant();
        if (apartment.Code == normalized) return;

        await CheckCodeAsync(apartment.BuildingId, normalized, apartment.Id);
        apartment.SetCode(normalized);
    }

    private async Task CheckCodeAsync(Guid buildingId, string code, Guid? excludedId = null)
    {
        var exists = await _apartmentRepository.AnyAsync(a =>
            a.BuildingId == buildingId && a.Code == code && (excludedId == null || a.Id != excludedId));

        if (exists)
            throw new BusinessException(VBuildingDomainErrorCodes.ApartmentCodeAlreadyExists)
                .WithData("0", code);
    }
}
