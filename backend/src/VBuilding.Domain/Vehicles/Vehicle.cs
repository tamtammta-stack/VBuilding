using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Vehicles;

public class Vehicle : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid ApartmentId { get; private set; }

    /// <summary>Resident who owns the vehicle; leave empty to track it at apartment level only.</summary>
    public Guid? ResidentId { get; private set; }

    /// <summary>
    /// Owner typed by hand when the vehicle belongs to somebody who is not a resident on file, such
    /// as a relative or an employer. Cleared whenever a resident is chosen, so there is one owner.
    /// </summary>
    public string? OwnerName { get; private set; }

    public string PlateNumber { get; private set; }
    public VehicleType Type { get; set; } = VehicleType.Motorbike;
    public string? Brand { get; set; }
    public string? Color { get; set; }

    /// <summary>Access card / RFID tag issued to the vehicle.</summary>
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

    /// <summary>Plate numbers are always normalized so comparisons and gate lookups never mismatch.</summary>
    public Vehicle SetPlateNumber(string plateNumber)
    {
        PlateNumber = NormalizePlateNumber(
            Check.NotNullOrWhiteSpace(plateNumber, nameof(plateNumber), VBuildingConsts.MaxLengths.PlateNumber));
        return this;
    }

    public Vehicle SetOwner(Guid apartmentId, Guid? residentId, string? ownerName = null)
    {
        ApartmentId = apartmentId;
        ResidentId = residentId;
        OwnerName = residentId.HasValue || ownerName.IsNullOrWhiteSpace()
            ? null
            : Check.Length(ownerName!.Trim(), nameof(ownerName), VBuildingConsts.MaxLengths.Name);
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
