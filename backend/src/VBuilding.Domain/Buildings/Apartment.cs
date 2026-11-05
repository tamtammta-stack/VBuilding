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

    /// <summary>Access cards handed to the apartment, counted per kind so reception can check a request against them.</summary>
    public IssuedCards Cards { get; private set; } = IssuedCards.None;

    /// <summary>Lived in by anyone at all, whoever that is; see <see cref="ApartmentStatus"/>.</summary>
    public bool IsOccupied => Status != ApartmentStatus.Vacant;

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

    /// <summary>Moves the apartment to another floor within the same building.</summary>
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

    public Apartment SetCards(IssuedCards cards)
    {
        Cards = cards;
        return this;
    }

    /// <summary>
    /// Status derived from the people currently living there. An apartment under repair is left untouched
    /// because that is an operational decision, not a consequence of resident data.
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
