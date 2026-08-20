using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Vehicles;

public class Vehicle : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid ApartmentId { get; private set; }

    /// <summary>Cư dân đứng tên xe; bỏ trống nếu chỉ quản lý theo căn hộ.</summary>
    public Guid? ResidentId { get; private set; }

    public string PlateNumber { get; private set; }
    public VehicleType Type { get; set; } = VehicleType.Motorbike;
    public string? Brand { get; set; }
    public string? Color { get; set; }

    /// <summary>Mã thẻ từ/RFID cấp cho xe.</summary>
    public string? CardNumber { get; set; }

    public DateTime? RegisteredAt { get; set; }
    public DateTime? ExpiredAt { get; set; }
    public bool IsActive { get; set; } = true;
    public string? Note { get; set; }

    private Vehicle()
    {
    }

    public Vehicle(Guid id, Guid? tenantId, Guid apartmentId, string plateNumber,
        VehicleType type = VehicleType.Motorbike, Guid? residentId = null) : base(id)
    {
        TenantId = tenantId;
        ApartmentId = apartmentId;
        ResidentId = residentId;
        Type = type;
        RegisteredAt = DateTime.UtcNow;
        SetPlateNumber(plateNumber);
    }

    /// <summary>Biển số luôn được chuẩn hóa để so sánh và tra cứu ở cổng không bị lệch.</summary>
    public Vehicle SetPlateNumber(string plateNumber)
    {
        PlateNumber = NormalizePlateNumber(
            Check.NotNullOrWhiteSpace(plateNumber, nameof(plateNumber), VBuildingConsts.MaxLengths.PlateNumber));
        return this;
    }

    public Vehicle SetOwner(Guid apartmentId, Guid? residentId)
    {
        ApartmentId = apartmentId;
        ResidentId = residentId;
        return this;
    }

    public static string NormalizePlateNumber(string? plateNumber) =>
        (plateNumber ?? string.Empty).Trim().ToUpperInvariant()
            .Replace(" ", string.Empty).Replace("-", string.Empty).Replace(".", string.Empty);
}

public enum VehicleType
{
    Motorbike = 0,
    Car = 1,
    Bicycle = 2,
    ElectricBike = 3,
    Other = 9
}
