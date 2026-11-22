using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Buildings;

/// <summary>
/// A real-estate project: the level above the building. A workspace that manages several
/// developments groups their buildings (or zones of one development) under one project each.
/// </summary>
public class Project : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }

    public string Code { get; private set; }
    public string Name { get; private set; }
    public string? Address { get; set; }
    public bool IsActive { get; set; } = true;

    private Project()
    {
    }

    public Project(Guid id, Guid? tenantId, string code, string name, string? address = null)
        : base(id)
    {
        TenantId = tenantId;
        SetCode(code);
        SetName(name);
        Address = address;
    }

    public Project SetCode(string code)
    {
        Code = Check.NotNullOrWhiteSpace(code, nameof(code), VBuildingConsts.MaxLengths.Code)
            .Trim().ToUpperInvariant();
        return this;
    }

    public Project SetName(string name)
    {
        Name = Check.NotNullOrWhiteSpace(name, nameof(name), VBuildingConsts.MaxLengths.Name).Trim();
        return this;
    }
}
