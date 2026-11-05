using Microsoft.AspNetCore.Authorization;
using VBuilding.Buildings;
using VBuilding.Permissions;
using VBuilding.Residents;
using VBuilding.Vehicles.Dtos;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Domain.Entities;
using Volo.Abp.Domain.Repositories;

namespace VBuilding.Vehicles;

[Authorize(VBuildingPermissions.Vehicles.Default)]
public class VehicleAppService : VBuildingAppService
{
    private readonly IRepository<Vehicle, Guid> _vehicleRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Resident, Guid> _residentRepository;
    private readonly VehicleManager _vehicleManager;

    public VehicleAppService(
        IRepository<Vehicle, Guid> vehicleRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Resident, Guid> residentRepository,
        VehicleManager vehicleManager)
    {
        _vehicleRepository = vehicleRepository;
        _apartmentRepository = apartmentRepository;
        _residentRepository = residentRepository;
        _vehicleManager = vehicleManager;
    }

    public async Task<PagedResultDto<VehicleDto>> GetListAsync(GetVehicleListDto input)
    {
        var query = await BuildQueryAsync(input);

        var totalCount = await AsyncExecuter.CountAsync(query);
        var items = await AsyncExecuter.ToListAsync(
            query.OrderBy(x => x.ApartmentCode).ThenBy(x => x.PlateNumber)
                .Skip(input.SkipCount)
                .Take(input.MaxResultCount));

        return new PagedResultDto<VehicleDto>(totalCount, items);
    }

    public async Task<VehicleDto> GetAsync(Guid id)
    {
        var query = await BuildQueryAsync(new GetVehicleListDto());
        return await AsyncExecuter.FirstOrDefaultAsync(query.Where(x => x.Id == id))
               ?? throw new EntityNotFoundException(typeof(Vehicle), id);
    }

    /// <summary>Quick lookup by plate number, used by security staff at the gate.</summary>
    public async Task<VehicleDto?> GetByPlateNumberAsync(string plateNumber)
    {
        var plate = Vehicle.NormalizePlateNumber(plateNumber);
        if (plate.IsNullOrEmpty()) return null;

        var query = await BuildQueryAsync(new GetVehicleListDto());
        return await AsyncExecuter.FirstOrDefaultAsync(query.Where(x => x.PlateNumber == plate));
    }

    [Authorize(VBuildingPermissions.Vehicles.Create)]
    public async Task<VehicleDto> CreateAsync(CreateUpdateVehicleDto input)
    {
        var apartment = await _apartmentRepository.GetAsync(input.ApartmentId);

        var vehicle = await _vehicleManager.CreateAsync(
            apartment.Id, input.PlateNumber, input.Type, input.ResidentId, input.OwnerName);

        MapToEntity(input, vehicle);
        await _vehicleRepository.InsertAsync(vehicle, autoSave: true);

        return await GetAsync(vehicle.Id);
    }

    [Authorize(VBuildingPermissions.Vehicles.Edit)]
    public async Task<VehicleDto> UpdateAsync(Guid id, CreateUpdateVehicleDto input)
    {
        var vehicle = await _vehicleRepository.GetAsync(id);
        var apartment = await _apartmentRepository.GetAsync(input.ApartmentId);

        await _vehicleManager.ChangeAsync(vehicle, apartment.Id, input.PlateNumber, input.ResidentId, input.OwnerName);
        MapToEntity(input, vehicle);

        await _vehicleRepository.UpdateAsync(vehicle, autoSave: true);
        return await GetAsync(vehicle.Id);
    }

    [Authorize(VBuildingPermissions.Vehicles.Delete)]
    public async Task DeleteAsync(Guid id) => await _vehicleRepository.DeleteAsync(id);

    // ---------------- helpers ----------------

    private static void MapToEntity(CreateUpdateVehicleDto input, Vehicle vehicle)
    {
        vehicle.Type = input.Type;
        vehicle.Brand = input.Brand;
        vehicle.Color = input.Color;
        vehicle.CardNumber = input.CardNumber;
        vehicle.ExpiredAt = input.ExpiredAt;
        vehicle.IsActive = input.IsActive;
        vehicle.Note = input.Note;
        if (input.RegisteredAt is { } registeredAt) vehicle.RegisteredAt = registeredAt;
    }

    private async Task<IQueryable<VehicleDto>> BuildQueryAsync(GetVehicleListDto input)
    {
        var vehicles = await _vehicleRepository.GetQueryableAsync();
        var apartments = await _apartmentRepository.GetQueryableAsync();
        var residents = await _residentRepository.GetQueryableAsync();

        if (input.ApartmentId is { } apartmentId) vehicles = vehicles.Where(v => v.ApartmentId == apartmentId);
        if (input.Type is { } type) vehicles = vehicles.Where(v => v.Type == type);
        if (input.BuildingId is { } buildingId) apartments = apartments.Where(a => a.BuildingId == buildingId);

        if (!input.Filter.IsNullOrWhiteSpace())
        {
            var filter = input.Filter!.Trim();
            var plate = Vehicle.NormalizePlateNumber(filter);

            // A term made only of separators normalises to an empty string, which would
            // match every plate, so the plate condition is dropped in that case.
            vehicles = vehicles.Where(v =>
                (plate != string.Empty && v.PlateNumber.Contains(plate)) ||
                (v.CardNumber != null && v.CardNumber.Contains(filter)) ||
                apartments.Any(a => a.Id == v.ApartmentId && a.Code.Contains(filter)));
        }

        return from vehicle in vehicles
               join apartment in apartments on vehicle.ApartmentId equals apartment.Id
               select new VehicleDto
               {
                   Id = vehicle.Id,
                   ApartmentId = apartment.Id,
                   ApartmentCode = apartment.Code,
                   ResidentId = vehicle.ResidentId,
                   ResidentName = residents
                       .Where(r => r.Id == vehicle.ResidentId)
                       .Select(r => r.FullName).FirstOrDefault(),
                   OwnerName = vehicle.OwnerName,
                   PlateNumber = vehicle.PlateNumber,
                   Type = vehicle.Type,
                   Brand = vehicle.Brand,
                   Color = vehicle.Color,
                   CardNumber = vehicle.CardNumber,
                   RegisteredAt = vehicle.RegisteredAt,
                   ExpiredAt = vehicle.ExpiredAt,
                   IsActive = vehicle.IsActive,
                   Note = vehicle.Note
               };
    }
}
