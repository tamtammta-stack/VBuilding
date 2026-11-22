using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Buildings;

/// <summary>A building or block; the root aggregate every piece of operational data hangs from.</summary>
public class Building : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }

    /// <summary>Every building belongs to exactly one project; see <see cref="Project"/>.</summary>
    public Guid ProjectId { get; private set; }

    public string Code { get; private set; }
    public string Name { get; private set; }
    public string? Address { get; set; }
    public int NumberOfFloors { get; set; }
    public bool IsActive { get; set; } = true;

    private Building()
    {
    }

    public Building(Guid id, Guid? tenantId, Guid projectId, string code, string name,
        string? address = null, int numberOfFloors = 0)
        : base(id)
    {
        TenantId = tenantId;
        ProjectId = projectId;
        SetCode(code);
        SetName(name);
        Address = address;
        NumberOfFloors = numberOfFloors;
    }

    public Building SetCode(string code)
    {
        Code = Check.NotNullOrWhiteSpace(code, nameof(code), VBuildingConsts.MaxLengths.Code)
            .Trim().ToUpperInvariant();
        return this;
    }

    public Building SetName(string name)
    {
        Name = Check.NotNullOrWhiteSpace(name, nameof(name), VBuildingConsts.MaxLengths.Name).Trim();
        return this;
    }

    /// <summary>Pass a project obtained from <see cref="ProjectManager.GetAssignableAsync"/>, which checks tenant and status.</summary>
    public Building MoveToProject(Guid projectId)
    {
        ProjectId = projectId;
        return this;
    }
}
