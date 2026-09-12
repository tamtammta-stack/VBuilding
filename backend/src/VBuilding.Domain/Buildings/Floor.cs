using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Buildings;

public class Floor : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid BuildingId { get; private set; }

    public string Name { get; private set; }
    public int Level { get; private set; }

    private Floor()
    {
    }

    public Floor(Guid id, Guid? tenantId, Guid buildingId, string name, int level) : base(id)
    {
        TenantId = tenantId;
        BuildingId = buildingId;
        Level = level;
        SetName(name);
    }

    public Floor SetName(string name)
    {
        Name = Check.NotNullOrWhiteSpace(name, nameof(name), VBuildingConsts.MaxLengths.Name).Trim();
        return this;
    }

    /// <summary>Uniqueness of the level inside the building is enforced by the app service.</summary>
    public Floor ChangeLevel(int level)
    {
        Level = level;
        return this;
    }
}
