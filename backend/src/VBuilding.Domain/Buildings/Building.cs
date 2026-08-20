using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Buildings;

/// <summary>Tòa nhà / block. Là aggregate root gốc của toàn bộ dữ liệu vận hành.</summary>
public class Building : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }

    public string Code { get; private set; }
    public string Name { get; private set; }
    public string? Address { get; set; }
    public int NumberOfFloors { get; set; }
    public bool IsActive { get; set; } = true;

    private Building()
    {
    }

    public Building(Guid id, Guid? tenantId, string code, string name, string? address = null, int numberOfFloors = 0)
        : base(id)
    {
        TenantId = tenantId;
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
}
