using Microsoft.AspNetCore.Authorization;
using VBuilding.Buildings.Dtos;
using VBuilding.Permissions;
using Volo.Abp;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Domain.Repositories;

namespace VBuilding.Buildings;

[Authorize(VBuildingPermissions.Buildings.Default)]
public class BuildingAppService : VBuildingAppService
{
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Floor, Guid> _floorRepository;

    public BuildingAppService(
        IRepository<Building, Guid> buildingRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Floor, Guid> floorRepository)
    {
        _buildingRepository = buildingRepository;
        _apartmentRepository = apartmentRepository;
        _floorRepository = floorRepository;
    }

    public async Task<ListResultDto<BuildingDto>> GetListAsync()
    {
        var buildings = await _buildingRepository.GetListAsync();
        var apartments = await _apartmentRepository.GetQueryableAsync();

        var counts = (await AsyncExecuter.ToListAsync(
                apartments.GroupBy(a => a.BuildingId)
                    .Select(g => new { BuildingId = g.Key, Count = g.Count() })))
            .ToDictionary(x => x.BuildingId, x => x.Count);

        var items = buildings
            .OrderBy(b => b.Code)
            .Select(b =>
            {
                var dto = ObjectMapper.Map<Building, BuildingDto>(b);
                dto.ApartmentCount = counts.GetValueOrDefault(b.Id);
                return dto;
            })
            .ToList();

        return new ListResultDto<BuildingDto>(items);
    }

    public async Task<BuildingDto> GetAsync(Guid id) =>
        ObjectMapper.Map<Building, BuildingDto>(await _buildingRepository.GetAsync(id));

    [Authorize(VBuildingPermissions.Buildings.Create)]
    public async Task<BuildingDto> CreateAsync(CreateUpdateBuildingDto input)
    {
        var building = new Building(GuidGenerator.Create(), CurrentTenant.Id,
            input.Code, input.Name, input.Address, input.NumberOfFloors)
        {
            IsActive = input.IsActive
        };

        await _buildingRepository.InsertAsync(building, autoSave: true);
        return ObjectMapper.Map<Building, BuildingDto>(building);
    }

    [Authorize(VBuildingPermissions.Buildings.Edit)]
    public async Task<BuildingDto> UpdateAsync(Guid id, CreateUpdateBuildingDto input)
    {
        var building = await _buildingRepository.GetAsync(id);

        building.SetCode(input.Code).SetName(input.Name);
        building.Address = input.Address;
        building.NumberOfFloors = input.NumberOfFloors;
        building.IsActive = input.IsActive;

        await _buildingRepository.UpdateAsync(building, autoSave: true);
        return ObjectMapper.Map<Building, BuildingDto>(building);
    }

    [Authorize(VBuildingPermissions.Buildings.Delete)]
    public async Task DeleteAsync(Guid id)
    {
        if (await _floorRepository.AnyAsync(f => f.BuildingId == id))
            throw new BusinessException(VBuildingDomainErrorCodes.BuildingHasFloors);

        await _buildingRepository.DeleteAsync(id);
    }
}
