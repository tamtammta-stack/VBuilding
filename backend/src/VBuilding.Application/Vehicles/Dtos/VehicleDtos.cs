using System.ComponentModel.DataAnnotations;
using Volo.Abp.Application.Dtos;

namespace VBuilding.Vehicles.Dtos;

public class VehicleDto : EntityDto<Guid>
{
    public Guid ApartmentId { get; set; }
    public string ApartmentCode { get; set; } = default!;
    public Guid? ResidentId { get; set; }
    public string? ResidentName { get; set; }

    /// <summary>Hand-typed owner, only ever set when <see cref="ResidentId"/> is empty.</summary>
    public string? OwnerName { get; set; }

    public string PlateNumber { get; set; } = default!;
    public VehicleType Type { get; set; }
    public string? Brand { get; set; }
    public string? Color { get; set; }
    public string? CardNumber { get; set; }
    public DateTime? RegisteredAt { get; set; }
    public DateTime? ExpiredAt { get; set; }
    public bool IsActive { get; set; }
    public string? Note { get; set; }
}

public class CreateUpdateVehicleDto
{
    [Required] public Guid ApartmentId { get; set; }
    public Guid? ResidentId { get; set; }
    [StringLength(VBuildingConsts.MaxLengths.Name)] public string? OwnerName { get; set; }
    [Required, StringLength(VBuildingConsts.MaxLengths.PlateNumber)] public string PlateNumber { get; set; } = default!;
    public VehicleType Type { get; set; } = VehicleType.Motorbike;
    [StringLength(VBuildingConsts.MaxLengths.Code)] public string? Brand { get; set; }
    [StringLength(VBuildingConsts.MaxLengths.Code)] public string? Color { get; set; }
    [StringLength(VBuildingConsts.MaxLengths.Code)] public string? CardNumber { get; set; }
    public DateTime? RegisteredAt { get; set; }
    public DateTime? ExpiredAt { get; set; }
    public bool IsActive { get; set; } = true;
    [StringLength(VBuildingConsts.MaxLengths.Note)] public string? Note { get; set; }
}

public class GetVehicleListDto : PagedAndSortedResultRequestDto
{
    public Guid? BuildingId { get; set; }
    public Guid? ApartmentId { get; set; }
    public VehicleType? Type { get; set; }

    /// <summary>Search by plate number, card number or apartment code.</summary>
    public string? Filter { get; set; }
}
