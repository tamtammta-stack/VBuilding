using VBuilding.Residents;
using Volo.Abp;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Domain.Services;

namespace VBuilding.Vehicles;

public class VehicleManager : DomainService
{
    private readonly IRepository<Vehicle, Guid> _vehicleRepository;
    private readonly IRepository<Resident, Guid> _residentRepository;

    public VehicleManager(
        IRepository<Vehicle, Guid> vehicleRepository,
        IRepository<Resident, Guid> residentRepository)
    {
        _vehicleRepository = vehicleRepository;
        _residentRepository = residentRepository;
    }

    public async Task<Vehicle> CreateAsync(Guid apartmentId, string plateNumber, VehicleType type,
        Guid? residentId, string? ownerName = null)
    {
        var plate = Vehicle.NormalizePlateNumber(plateNumber);
        await CheckPlateNumberAsync(plate);
        await CheckOwnerAsync(residentId, apartmentId);

        return new Vehicle(GuidGenerator.Create(), CurrentTenant.Id, apartmentId, plate, type, residentId)
            .SetOwner(apartmentId, residentId, ownerName);
    }

    public async Task ChangeAsync(Vehicle vehicle, Guid apartmentId, string plateNumber,
        Guid? residentId, string? ownerName = null)
    {
        var plate = Vehicle.NormalizePlateNumber(plateNumber);
        if (plate != vehicle.PlateNumber)
        {
            await CheckPlateNumberAsync(plate, vehicle.Id);
            vehicle.SetPlateNumber(plate);
        }

        await CheckOwnerAsync(residentId, apartmentId);
        vehicle.SetOwner(apartmentId, residentId, ownerName);
    }

    /// <summary>Plate numbers are unique per tenant (ABP's query filter already scopes to the tenant).</summary>
    private async Task CheckPlateNumberAsync(string plate, Guid? excludedId = null)
    {
        var exists = await _vehicleRepository.AnyAsync(v =>
            v.PlateNumber == plate && (excludedId == null || v.Id != excludedId));

        if (exists)
            throw new BusinessException(VBuildingDomainErrorCodes.PlateNumberAlreadyExists).WithData("0", plate);
    }

    private async Task CheckOwnerAsync(Guid? residentId, Guid apartmentId)
    {
        if (residentId is not { } id) return;

        if (!await _residentRepository.AnyAsync(r => r.Id == id && r.ApartmentId == apartmentId))
            throw new BusinessException(VBuildingDomainErrorCodes.ResidentNotInApartment);
    }
}
