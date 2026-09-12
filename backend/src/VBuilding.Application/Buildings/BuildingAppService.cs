using Microsoft.AspNetCore.Authorization;
using VBuilding.Buildings.Dtos;
using VBuilding.Features;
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
    private readonly PlanLimitChecker _planLimits;

    public BuildingAppService(
        IRepository<Building, Guid> buildingRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Floor, Guid> floorRepository,
        PlanLimitChecker planLimits)
    {
        _buildingRepository = buildingRepository;
        _apartmentRepository = apartmentRepository;
        _floorRepository = floorRepository;
        _planLimits = planLimits;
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
        // Counted before the insert, so the plan allows exactly as many buildings as it says.
        await _planLimits.CheckLimitAsync(VBuildingFeatures.Limits.MaxBuildings,
            await _buildingRepository.GetCountAsync(), L["Resource:Buildings"].Value,
            VBuildingFeatures.FreeTier.MaxBuildings);

        // Checked here so a duplicate code returns a readable message instead of a
        // unique-index violation from SQL Server.
        await CheckCodeAsync(input.Code);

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
        await CheckCodeAsync(input.Code, id);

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

    /// <summary>Building codes are unique within a tenant.</summary>
    private async Task CheckCodeAsync(string code, Guid? excludedId = null)
    {
        var normalized = code.Trim().ToUpperInvariant();

        var exists = await _buildingRepository.AnyAsync(b =>
            b.Code == normalized && (excludedId == null || b.Id != excludedId));

        if (exists)
            throw new BusinessException(VBuildingDomainErrorCodes.BuildingCodeAlreadyExists)
                .WithData("0", normalized);
    }
}
