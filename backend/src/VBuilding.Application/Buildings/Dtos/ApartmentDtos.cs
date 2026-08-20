using System.ComponentModel.DataAnnotations;
using VBuilding.Residents.Dtos;
using VBuilding.Vehicles.Dtos;
using Volo.Abp.Application.Dtos;

namespace VBuilding.Buildings.Dtos;

public class ApartmentDto : EntityDto<Guid>
{
    public Guid BuildingId { get; set; }
    public string BuildingName { get; set; } = default!;
    public Guid FloorId { get; set; }
    public string FloorName { get; set; } = default!;
    public int Level { get; set; }

    public string Code { get; set; } = default!;
    public decimal Area { get; set; }
    public int BedroomCount { get; set; }
    public ApartmentStatus Status { get; set; }

    public int ResidentCount { get; set; }
    public int VehicleCount { get; set; }
    public string? PrimaryContactName { get; set; }
    public string? PrimaryContactPhone { get; set; }
}

public class ApartmentDetailDto : ApartmentDto
{
    public List<ResidentDto> Residents { get; set; } = new();
    public List<VehicleDto> Vehicles { get; set; } = new();
    public List<PetDto> Pets { get; set; } = new();
}

/// <summary>Lightweight shape for dropdowns; not paged.</summary>
public class ApartmentLookupDto : EntityDto<Guid>
{
    public string Code { get; set; } = default!;
    public string FloorName { get; set; } = default!;
    public int Level { get; set; }
}

public class CreateUpdateApartmentDto
{
    [Required] public Guid FloorId { get; set; }
    [Required, StringLength(VBuildingConsts.MaxLengths.Code)] public string Code { get; set; } = default!;
    [Range(0, 10000)] public decimal Area { get; set; }
    [Range(0, 20)] public int BedroomCount { get; set; }
    public ApartmentStatus Status { get; set; } = ApartmentStatus.Vacant;
}

public class GetApartmentListDto : PagedAndSortedResultRequestDto
{
    public Guid? BuildingId { get; set; }
    public Guid? FloorId { get; set; }
    public ApartmentStatus? Status { get; set; }

    /// <summary>Search by apartment code, resident name or phone number.</summary>
    public string? Filter { get; set; }
}

public class PetDto : EntityDto<Guid>
{
    public Guid ApartmentId { get; set; }
    public string Name { get; set; } = default!;
    public string Species { get; set; } = default!;
    public string? Breed { get; set; }
    public string? Color { get; set; }
    public DateTime? VaccinatedAt { get; set; }
    public bool IsActive { get; set; }
    public string? Note { get; set; }
}
