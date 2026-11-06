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
    private readonly IRepository<Project, Guid> _projectRepository;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Floor, Guid> _floorRepository;
    private readonly PlanLimitChecker _planLimits;

    public BuildingAppService(
        IRepository<Project, Guid> projectRepository,
        IRepository<Building, Guid> buildingRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Floor, Guid> floorRepository,
        PlanLimitChecker planLimits)
    {
        _projectRepository = projectRepository;
        _buildingRepository = buildingRepository;
        _apartmentRepository = apartmentRepository;
        _floorRepository = floorRepository;
        _planLimits = planLimits;
    }

    /// <summary>Every building, or those of one project; ordered by project then code.</summary>
    public async Task<ListResultDto<BuildingDto>> GetListAsync(Guid? projectId = null)
    {
        var buildings = await _buildingRepository.GetListAsync(b => projectId == null || b.ProjectId == projectId);
        var projectNames = await ProjectNamesAsync();
        var counts = await ApartmentCountsAsync();

        var items = buildings
            .Select(b => ToDto(b, projectNames, counts))
            .OrderBy(b => b.ProjectName).ThenBy(b => b.Code)
            .ToList();

        return new ListResultDto<BuildingDto>(items);
    }

    public async Task<BuildingDto> GetAsync(Guid id)
    {
        var building = await _buildingRepository.GetAsync(id);
        return ToDto(building, await ProjectNamesAsync(), await ApartmentCountsAsync());
    }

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
        var project = await _projectRepository.GetAsync(input.ProjectId);

        var building = new Building(GuidGenerator.Create(), CurrentTenant.Id, project.Id,
            input.Code, input.Name, input.Address, input.NumberOfFloors)
        {
            IsActive = input.IsActive
        };

        await _buildingRepository.InsertAsync(building, autoSave: true);
        return ToDto(building, project);
    }

    [Authorize(VBuildingPermissions.Buildings.Edit)]
    public async Task<BuildingDto> UpdateAsync(Guid id, CreateUpdateBuildingDto input)
    {
        var building = await _buildingRepository.GetAsync(id);
        await CheckCodeAsync(input.Code, id);
        // GetAsync, not FindAsync: moving a building to a project of another tenant or to a
        // deleted one has to fail loudly, and the tenant filter makes both look like "not found".
        var project = await _projectRepository.GetAsync(input.ProjectId);

        building.SetCode(input.Code).SetName(input.Name).MoveToProject(project.Id);
        building.Address = input.Address;
        building.NumberOfFloors = input.NumberOfFloors;
        building.IsActive = input.IsActive;

        await _buildingRepository.UpdateAsync(building, autoSave: true);
        return ToDto(building, project);
    }

    [Authorize(VBuildingPermissions.Buildings.Delete)]
    public async Task DeleteAsync(Guid id)
    {
        if (await _floorRepository.AnyAsync(f => f.BuildingId == id))
            throw new BusinessException(VBuildingDomainErrorCodes.BuildingHasFloors);

        await _buildingRepository.DeleteAsync(id);
    }

    private BuildingDto ToDto(Building building, Project project)
    {
        var dto = ObjectMapper.Map<Building, BuildingDto>(building);
        dto.ProjectName = project.Name;
        return dto;
    }

    private BuildingDto ToDto(Building building, Dictionary<Guid, string> projectNames,
        Dictionary<Guid, int> apartmentCounts)
    {
        var dto = ObjectMapper.Map<Building, BuildingDto>(building);
        dto.ProjectName = projectNames.GetValueOrDefault(building.ProjectId, string.Empty);
        dto.ApartmentCount = apartmentCounts.GetValueOrDefault(building.Id);
        return dto;
    }

    private async Task<Dictionary<Guid, string>> ProjectNamesAsync()
    {
        var projects = await _projectRepository.GetQueryableAsync();
        var rows = await AsyncExecuter.ToListAsync(projects.Select(p => new { p.Id, p.Name }));
        return rows.ToDictionary(p => p.Id, p => p.Name);
    }

    private async Task<Dictionary<Guid, int>> ApartmentCountsAsync()
    {
        var apartments = await _apartmentRepository.GetQueryableAsync();
        var rows = await AsyncExecuter.ToListAsync(
            apartments.GroupBy(a => a.BuildingId).Select(g => new { BuildingId = g.Key, Count = g.Count() }));
        return rows.ToDictionary(x => x.BuildingId, x => x.Count);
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
