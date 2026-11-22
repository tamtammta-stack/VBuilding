using Microsoft.AspNetCore.Authorization;
using VBuilding.Buildings.Dtos;
using VBuilding.Permissions;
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
    private readonly ProjectManager _projectManager;

    public ProjectAppService(
        IRepository<Project, Guid> projectRepository,
        IRepository<Building, Guid> buildingRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        ProjectManager projectManager)
    {
        _projectRepository = projectRepository;
        _buildingRepository = buildingRepository;
        _apartmentRepository = apartmentRepository;
        _projectManager = projectManager;
    }

    public async Task<ListResultDto<ProjectDto>> GetListAsync()
    {
        var projects = await _projectRepository.GetListAsync();
        var counts = await CountPerProjectAsync();

        var items = projects
            .OrderBy(p => p.Code)
            .Select(p => ToDto(p, counts))
            .ToList();

        return new ListResultDto<ProjectDto>(items);
    }

    public async Task<ProjectDto> GetAsync(Guid id) =>
        await ToDtoAsync(await _projectRepository.GetAsync(id));

    [Authorize(VBuildingPermissions.Projects.Create)]
    public async Task<ProjectDto> CreateAsync(CreateUpdateProjectDto input)
    {
        var project = await _projectManager.CreateAsync(input.Code, input.Name, input.Address);
        project.IsActive = input.IsActive;

        await _projectRepository.InsertAsync(project, autoSave: true);
        // A project that did not exist a moment ago holds nothing, so there is nothing to count.
        return ObjectMapper.Map<Project, ProjectDto>(project);
    }

    [Authorize(VBuildingPermissions.Projects.Edit)]
    public async Task<ProjectDto> UpdateAsync(Guid id, CreateUpdateProjectDto input)
    {
        var project = await _projectRepository.GetAsync(id);

        await _projectManager.ChangeCodeAsync(project, input.Code);
        project.SetName(input.Name);
        project.Address = input.Address;
        project.IsActive = input.IsActive;

        await _projectRepository.UpdateAsync(project, autoSave: true);
        return await ToDtoAsync(project);
    }

    [Authorize(VBuildingPermissions.Projects.Delete)]
    public async Task DeleteAsync(Guid id)
    {
        await _projectManager.EnsureCanDeleteAsync(id);
        await _projectRepository.DeleteAsync(id);
    }

    private ProjectDto ToDto(Project project, Dictionary<Guid, (int Buildings, int Apartments)> counts)
    {
        var dto = ObjectMapper.Map<Project, ProjectDto>(project);
        (dto.BuildingCount, dto.ApartmentCount) = counts.GetValueOrDefault(project.Id);
        return dto;
    }

    private async Task<ProjectDto> ToDtoAsync(Project project) =>
        ToDto(project, await CountPerProjectAsync(project.Id));

    /// <summary>
    /// Buildings and apartments per project, in one query rather than one per row; narrowed to a
    /// single project when only that one is wanted.
    /// </summary>
    private async Task<Dictionary<Guid, (int Buildings, int Apartments)>> CountPerProjectAsync(
        Guid? projectId = null)
    {
        var buildings = (await _buildingRepository.GetQueryableAsync())
            .Where(b => projectId == null || b.ProjectId == projectId);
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
}
