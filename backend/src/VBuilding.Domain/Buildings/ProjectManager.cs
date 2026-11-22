using Volo.Abp;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Domain.Services;

namespace VBuilding.Buildings;

/// <summary>
/// Rules about projects that reach beyond a single entity: codes are unique within a tenant,
/// a project holding buildings cannot be removed, and an inactive project takes no new buildings.
/// </summary>
public class ProjectManager : DomainService
{
    private readonly IRepository<Project, Guid> _projectRepository;
    private readonly IRepository<Building, Guid> _buildingRepository;

    public ProjectManager(
        IRepository<Project, Guid> projectRepository,
        IRepository<Building, Guid> buildingRepository)
    {
        _projectRepository = projectRepository;
        _buildingRepository = buildingRepository;
    }

    public async Task<Project> CreateAsync(string code, string name, string? address)
    {
        var normalized = Normalize(code);
        await CheckCodeAsync(normalized);

        return new Project(GuidGenerator.Create(), CurrentTenant.Id, normalized, name, address);
    }

    public async Task ChangeCodeAsync(Project project, string code)
    {
        var normalized = Normalize(code);
        if (project.Code == normalized) return;

        await CheckCodeAsync(normalized, project.Id);
        project.SetCode(normalized);
    }

    public async Task EnsureCanDeleteAsync(Guid projectId)
    {
        if (await _buildingRepository.AnyAsync(b => b.ProjectId == projectId))
            throw new BusinessException(VBuildingDomainErrorCodes.ProjectHasBuildings);
    }

    /// <summary>
    /// The project a building is about to be placed under. GetAsync rather than FindAsync: a
    /// project of another tenant or a deleted one must fail loudly, and the tenant filter makes
    /// both look like "not found". A building already under an inactive project may stay there,
    /// so editing its other fields does not force a move.
    /// </summary>
    public async Task<Project> GetAssignableAsync(Guid projectId, Guid? currentProjectId = null)
    {
        var project = await _projectRepository.GetAsync(projectId);

        if (!project.IsActive && project.Id != currentProjectId)
            throw new BusinessException(VBuildingDomainErrorCodes.ProjectInactive)
                .WithData("0", project.Name);

        return project;
    }

    private static string Normalize(string code) => code.Trim().ToUpperInvariant();

    private async Task CheckCodeAsync(string code, Guid? excludedId = null)
    {
        var exists = await _projectRepository.AnyAsync(p =>
            p.Code == code && (excludedId == null || p.Id != excludedId));

        if (exists)
            throw new BusinessException(VBuildingDomainErrorCodes.ProjectCodeAlreadyExists)
                .WithData("0", code);
    }
}
