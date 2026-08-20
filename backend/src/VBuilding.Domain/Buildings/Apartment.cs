using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Buildings;

public class Apartment : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid BuildingId { get; private set; }
    public Guid FloorId { get; private set; }

    public string Code { get; private set; }
    public decimal Area { get; set; }
    public int BedroomCount { get; set; }
    public ApartmentStatus Status { get; private set; } = ApartmentStatus.Vacant;

    private Apartment()
    {
    }

    public Apartment(Guid id, Guid? tenantId, Guid buildingId, Guid floorId, string code,
        decimal area = 0, int bedroomCount = 0, ApartmentStatus status = ApartmentStatus.Vacant) : base(id)
    {
        TenantId = tenantId;
        BuildingId = buildingId;
        FloorId = floorId;
        Area = area;
        BedroomCount = bedroomCount;
        Status = status;
        SetCode(code);
    }

    public Apartment SetCode(string code)
    {
        Code = Check.NotNullOrWhiteSpace(code, nameof(code), VBuildingConsts.MaxLengths.Code)
            .Trim().ToUpperInvariant();
        return this;
    }

    /// <summary>Chuyển tầng trong cùng một tòa nhà.</summary>
    public Apartment MoveToFloor(Guid floorId)
    {
        FloorId = floorId;
        return this;
    }

    public Apartment SetStatus(ApartmentStatus status)
    {
        Status = status;
        return this;
    }

    /// <summary>
    /// Trạng thái suy ra từ nhân khẩu đang cư trú. Căn đang sửa chữa được giữ nguyên
    /// vì đó là quyết định vận hành, không phải hệ quả của dữ liệu cư dân.
    /// </summary>
    public Apartment SyncStatus(bool hasActiveResident, bool hasTenantResident)
    {
        if (Status == ApartmentStatus.UnderRepair) return this;

        Status = !hasActiveResident
            ? ApartmentStatus.Vacant
            : hasTenantResident ? ApartmentStatus.Renting : ApartmentStatus.Occupied;

        return this;
    }
}
