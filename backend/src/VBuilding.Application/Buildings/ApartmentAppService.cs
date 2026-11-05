using Microsoft.AspNetCore.Authorization;
using VBuilding.Buildings.Dtos;
using VBuilding.Features;
using VBuilding.Permissions;
using VBuilding.Pets;
using VBuilding.Residents;
using VBuilding.Residents.Dtos;
using VBuilding.Vehicles;
using VBuilding.Vehicles.Dtos;
using Volo.Abp;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Domain.Entities;
using Volo.Abp.Domain.Repositories;

namespace VBuilding.Buildings;

[Authorize(VBuildingPermissions.Apartments.Default)]
public class ApartmentAppService : VBuildingAppService
{
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Floor, Guid> _floorRepository;
    private readonly IRepository<Resident, Guid> _residentRepository;
    private readonly IRepository<Vehicle, Guid> _vehicleRepository;
    private readonly IRepository<Pet, Guid> _petRepository;
    private readonly IRepository<Volo.Abp.Identity.IdentityUser, Guid> _userRepository;
    private readonly ApartmentManager _apartmentManager;
    private readonly ResidentScopeProvider _residentScope;
    private readonly PlanLimitChecker _planLimits;

    public ApartmentAppService(
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Building, Guid> buildingRepository,
        IRepository<Floor, Guid> floorRepository,
        IRepository<Resident, Guid> residentRepository,
        IRepository<Vehicle, Guid> vehicleRepository,
        IRepository<Pet, Guid> petRepository,
        IRepository<Volo.Abp.Identity.IdentityUser, Guid> userRepository,
        ApartmentManager apartmentManager,
        ResidentScopeProvider residentScope,
        PlanLimitChecker planLimits)
    {
        _apartmentRepository = apartmentRepository;
        _buildingRepository = buildingRepository;
        _floorRepository = floorRepository;
        _residentRepository = residentRepository;
        _vehicleRepository = vehicleRepository;
        _petRepository = petRepository;
        _userRepository = userRepository;
        _apartmentManager = apartmentManager;
        _residentScope = residentScope;
        _planLimits = planLimits;
    }

    public async Task<PagedResultDto<ApartmentDto>> GetListAsync(GetApartmentListDto input)
    {
        var query = await BuildListQueryAsync(input);

        var totalCount = await AsyncExecuter.CountAsync(query);
        var items = await AsyncExecuter.ToListAsync(
            query.OrderBy(x => x.Level).ThenBy(x => x.Code)
                .Skip(input.SkipCount)
                .Take(input.MaxResultCount));

        return new PagedResultDto<ApartmentDto>(totalCount, items);
    }

    /// <summary>All apartments of a building in a lightweight shape, for dropdowns.</summary>
    public async Task<ListResultDto<ApartmentLookupDto>> GetLookupAsync(Guid buildingId)
    {
        var apartments = await ScopeToCallerAsync(await _apartmentRepository.GetQueryableAsync());
        var floors = await _floorRepository.GetQueryableAsync();

        var query = from apartment in apartments.Where(a => a.BuildingId == buildingId)
                    join floor in floors on apartment.FloorId equals floor.Id
                    orderby floor.Level, apartment.Code
                    select new ApartmentLookupDto
                    {
                        Id = apartment.Id,
                        Code = apartment.Code,
                        FloorName = floor.Name,
                        Level = floor.Level
                    };

        return new ListResultDto<ApartmentLookupDto>(await AsyncExecuter.ToListAsync(query));
    }

    /// <summary>Apartment details including residents, vehicles and pets.</summary>
    public async Task<ApartmentDetailDto> GetAsync(Guid id)
    {
        var query = await BuildListQueryAsync(new GetApartmentListDto());
        var summary = await AsyncExecuter.FirstOrDefaultAsync(query.Where(x => x.Id == id))
            ?? throw new EntityNotFoundException(typeof(Apartment), id);

        var detail = ObjectMapper.Map<ApartmentDto, ApartmentDetailDto>(summary);

        var residents = await _residentRepository.GetListAsync(r => r.ApartmentId == id);
        // Resident logins are looked up in one go so the "app account" column is filled in.
        var linkedUserIds = residents.Where(r => r.UserId.HasValue).Select(r => r.UserId!.Value).ToList();
        var linkedUsers = linkedUserIds.Count == 0
            ? new List<Volo.Abp.Identity.IdentityUser>()
            : await _userRepository.GetListAsync(u => linkedUserIds.Contains(u.Id));

        detail.Residents = residents
            .OrderByDescending(r => r.IsPrimaryContact).ThenBy(r => r.FullName)
            .Select(r =>
            {
                var dto = ObjectMapper.Map<Resident, ResidentDto>(r);
                dto.ApartmentCode = summary.Code;
                dto.BuildingId = summary.BuildingId;
                dto.BuildingName = summary.BuildingName;
                dto.UserName = linkedUsers.FirstOrDefault(u => u.Id == r.UserId)?.UserName;
                return dto;
            })
            .ToList();

        var vehicles = await _vehicleRepository.GetListAsync(v => v.ApartmentId == id);
        detail.Vehicles = vehicles.OrderBy(v => v.PlateNumber)
            .Select(v =>
            {
                var dto = ObjectMapper.Map<Vehicle, VehicleDto>(v);
                dto.ApartmentCode = summary.Code;
                dto.ResidentName = residents.FirstOrDefault(r => r.Id == v.ResidentId)?.FullName;
                return dto;
            })
            .ToList();

        var pets = await _petRepository.GetListAsync(p => p.ApartmentId == id);
        detail.Pets = ObjectMapper.Map<List<Pet>, List<PetDto>>(pets);

        return detail;
    }

    [Authorize(VBuildingPermissions.Apartments.Create)]
    public async Task<ApartmentDetailDto> CreateAsync(CreateUpdateApartmentDto input)
    {
        // The ceiling is on the workspace, not on one building: a plan sells a portfolio size,
        // so the count deliberately ignores which building the apartment is going into.
        await _planLimits.CheckLimitAsync(VBuildingFeatures.Limits.MaxApartments,
            await _apartmentRepository.GetCountAsync(), L["Resource:Apartments"].Value,
            VBuildingFeatures.FreeTier.MaxApartments);

        var floor = await _floorRepository.GetAsync(input.FloorId);
        var apartment = await _apartmentManager.CreateApartmentAsync(
            floor, input.Code, input.Area, input.BedroomCount, input.Status);
        apartment.SetCards(input.Cards.ToValue());

        await _apartmentRepository.InsertAsync(apartment, autoSave: true);
        return await GetAsync(apartment.Id);
    }

    [Authorize(VBuildingPermissions.Apartments.Edit)]
    public async Task<ApartmentDetailDto> UpdateAsync(Guid id, CreateUpdateApartmentDto input)
    {
        var apartment = await _apartmentRepository.GetAsync(id);
        var floor = await _floorRepository.GetAsync(input.FloorId);

        if (floor.BuildingId != apartment.BuildingId)
            throw new UserFriendlyException(L["CannotMoveApartmentToAnotherBuilding"]);

        await _apartmentManager.ChangeCodeAsync(apartment, input.Code);
        apartment.MoveToFloor(floor.Id).SetStatus(input.Status).SetCards(input.Cards.ToValue());
        apartment.Area = input.Area;
        apartment.BedroomCount = input.BedroomCount;

        await _apartmentRepository.UpdateAsync(apartment, autoSave: true);
        return await GetAsync(apartment.Id);
    }

    [Authorize(VBuildingPermissions.Apartments.Delete)]
    public async Task DeleteAsync(Guid id)
    {
        // Soft delete does not cascade to child records, so block deletion while related data still exists.
        if (await _residentRepository.AnyAsync(r => r.ApartmentId == id))
            throw new BusinessException(VBuildingDomainErrorCodes.ApartmentHasResidents);

        if (await _vehicleRepository.AnyAsync(v => v.ApartmentId == id))
            throw new BusinessException(VBuildingDomainErrorCodes.ApartmentHasVehicles);

        if (await _petRepository.AnyAsync(p => p.ApartmentId == id))
            throw new BusinessException(VBuildingDomainErrorCodes.ApartmentHasPets);

        await _apartmentRepository.DeleteAsync(id);
    }

    // ---------------- helpers ----------------

    /// <summary>
    /// A resident may only see the apartment they live in; staff see the whole tenant, so the
    /// contact details of neighbours stay private.
    ///
    /// Ticket handling counts as staff even without apartment-editing rights: a technician has to
    /// pick an apartment when raising or assigning a maintenance request, and the security and
    /// technician roles hold no apartment write permission and have no resident record of their own.
    /// </summary>
    private async Task<IQueryable<Apartment>> ScopeToCallerAsync(IQueryable<Apartment> apartments)
    {
        var isStaff = await _residentScope.IsStaffAsync(
            VBuildingPermissions.Apartments.Edit,
            VBuildingPermissions.Cases.Process,
            VBuildingPermissions.Cases.Assign);

        if (isStaff) return apartments;

        var callerApartmentIds = await _residentScope.GetCallerApartmentIdsAsync();
        return apartments.Where(a => callerApartmentIds.Contains(a.Id));
    }

    /// <summary>Query that already joins building/floor names and primary-contact info to avoid N+1.</summary>
    private async Task<IQueryable<ApartmentDto>> BuildListQueryAsync(GetApartmentListDto input)
    {
        var apartments = await _apartmentRepository.GetQueryableAsync();
        var buildings = await _buildingRepository.GetQueryableAsync();
        var floors = await _floorRepository.GetQueryableAsync();
        var residents = await _residentRepository.GetQueryableAsync();
        var vehicles = await _vehicleRepository.GetQueryableAsync();

        if (input.BuildingId is { } buildingId) apartments = apartments.Where(a => a.BuildingId == buildingId);
        if (input.FloorId is { } floorId) apartments = apartments.Where(a => a.FloorId == floorId);
        if (input.Status is { } status) apartments = apartments.Where(a => a.Status == status);
        else if (input.IsOccupied is { } occupied)
            apartments = apartments.Where(a => (a.Status != ApartmentStatus.Vacant) == occupied);

        if (!input.Filter.IsNullOrWhiteSpace())
        {
            var filter = input.Filter!.Trim();
            apartments = apartments.Where(a =>
                a.Code.Contains(filter) ||
                residents.Any(r => r.ApartmentId == a.Id &&
                                   (r.FullName.Contains(filter) ||
                                    (r.Phone != null && r.Phone.Contains(filter)))));
        }

        apartments = await ScopeToCallerAsync(apartments);

        return from apartment in apartments
               join building in buildings on apartment.BuildingId equals building.Id
               join floor in floors on apartment.FloorId equals floor.Id
               select new ApartmentDto
               {
                   Id = apartment.Id,
                   BuildingId = building.Id,
                   BuildingName = building.Name,
                   FloorId = floor.Id,
                   FloorName = floor.Name,
                   Level = floor.Level,
                   Code = apartment.Code,
                   Area = apartment.Area,
                   BedroomCount = apartment.BedroomCount,
                   Status = apartment.Status,
                   Cards = new IssuedCardsDto
                   {
                       Elevator = apartment.Cards.Elevator,
                       Car = apartment.Cards.Car,
                       Motorbike = apartment.Cards.Motorbike,
                       Bicycle = apartment.Cards.Bicycle
                   },
                   ResidentCount = residents.Count(r => r.ApartmentId == apartment.Id && r.IsActive),
                   VehicleCount = vehicles.Count(v => v.ApartmentId == apartment.Id && v.IsActive),
                   PrimaryContactName = residents
                       .Where(r => r.ApartmentId == apartment.Id && r.IsPrimaryContact)
                       .Select(r => r.FullName).FirstOrDefault(),
                   PrimaryContactPhone = residents
                       .Where(r => r.ApartmentId == apartment.Id && r.IsPrimaryContact)
                       .Select(r => r.Phone).FirstOrDefault()
               };
    }
}
