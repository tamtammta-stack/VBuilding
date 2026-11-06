using Microsoft.AspNetCore.Authorization;
using VBuilding.Buildings.Dtos;
using VBuilding.Permissions;
using Volo.Abp;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Domain.Repositories;

namespace VBuilding.Buildings;

/// <summary>
/// The projects of a workspace and the buildings counted under each. A project is plain grouping,
/// so unlike buildings it is not metered by the subscription plan.
/// </summary>
[Authorize(VBuildingPermissions.Projects.Default)]
public class ProjectAppService : VBuildingAppService
{
    private readonly IRepository<Project, Guid> _projectRepository;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;

    public ProjectAppService(
        IRepository<Project, Guid> projectRepository,
        IRepository<Building, Guid> buildingRepository,
        IRepository<Apartment, Guid> apartmentRepository)
    {
        _projectRepository = projectRepository;
        _buildingRepository = buildingRepository;
        _apartmentRepository = apartmentRepository;
    }

    public async Task<ListResultDto<ProjectDto>> GetListAsync()
    {
        var projects = await _projectRepository.GetListAsync();
        var counts = await CountPerProjectAsync();

        var items = projects
            .OrderBy(p => p.Code)
            .Select(p =>
            {
                var dto = ObjectMapper.Map<Project, ProjectDto>(p);
                (dto.BuildingCount, dto.ApartmentCount) = counts.GetValueOrDefault(p.Id);
                return dto;
            })
            .ToList();

        return new ListResultDto<ProjectDto>(items);
    }

    public async Task<ProjectDto> GetAsync(Guid id) =>
        ObjectMapper.Map<Project, ProjectDto>(await _projectRepository.GetAsync(id));

    [Authorize(VBuildingPermissions.Projects.Create)]
    public async Task<ProjectDto> CreateAsync(CreateUpdateProjectDto input)
    {
        await CheckCodeAsync(input.Code);

        var project = new Project(GuidGenerator.Create(), CurrentTenant.Id, input.Code, input.Name, input.Address)
        {
            IsActive = input.IsActive
        };

        await _projectRepository.InsertAsync(project, autoSave: true);
        return ObjectMapper.Map<Project, ProjectDto>(project);
    }

    [Authorize(VBuildingPermissions.Projects.Edit)]
    public async Task<ProjectDto> UpdateAsync(Guid id, CreateUpdateProjectDto input)
    {
        var project = await _projectRepository.GetAsync(id);
        await CheckCodeAsync(input.Code, id);

        project.SetCode(input.Code).SetName(input.Name);
        project.Address = input.Address;
        project.IsActive = input.IsActive;

        await _projectRepository.UpdateAsync(project, autoSave: true);
        return ObjectMapper.Map<Project, ProjectDto>(project);
    }

    [Authorize(VBuildingPermissions.Projects.Delete)]
    public async Task DeleteAsync(Guid id)
    {
        if (await _buildingRepository.AnyAsync(b => b.ProjectId == id))
            throw new BusinessException(VBuildingDomainErrorCodes.ProjectHasBuildings);

        await _projectRepository.DeleteAsync(id);
    }

    /// <summary>Buildings and apartments per project, in one query each rather than one per row.</summary>
    private async Task<Dictionary<Guid, (int Buildings, int Apartments)>> CountPerProjectAsync()
    {
        var buildings = await _buildingRepository.GetQueryableAsync();
        var apartments = await _apartmentRepository.GetQueryableAsync();

        var rows = await AsyncExecuter.ToListAsync(
            buildings.GroupJoin(apartments, b => b.Id, a => a.BuildingId, (b, apts) => new
            {
                b.ProjectId,
                Apartments = apts.Count()
            }));

        return rows
            .GroupBy(r => r.ProjectId)
            .ToDictionary(g => g.Key, g => (g.Count(), g.Sum(r => r.Apartments)));
    }

    /// <summary>Project codes are unique within a tenant.</summary>
    private async Task CheckCodeAsync(string code, Guid? excludedId = null)
    {
        var normalized = code.Trim().ToUpperInvariant();

        var exists = await _projectRepository.AnyAsync(p =>
            p.Code == normalized && (excludedId == null || p.Id != excludedId));

        if (exists)
            throw new BusinessException(VBuildingDomainErrorCodes.ProjectCodeAlreadyExists)
                .WithData("0", normalized);
    }
}
