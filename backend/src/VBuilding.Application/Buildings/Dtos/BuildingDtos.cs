using System.ComponentModel.DataAnnotations;
using Volo.Abp.Application.Dtos;

namespace VBuilding.Buildings.Dtos;

public class BuildingDto : AuditedEntityDto<Guid>
{
    public Guid ProjectId { get; set; }
    public string ProjectName { get; set; } = default!;
    public string Code { get; set; } = default!;
    public string Name { get; set; } = default!;
    public string? Address { get; set; }
    public int NumberOfFloors { get; set; }
    public bool IsActive { get; set; }
    public int ApartmentCount { get; set; }
}

public class CreateUpdateBuildingDto
{
    /// <summary>Nullable so that [Required] can reject a missing value; a bare Guid would arrive as Guid.Empty.</summary>
    [Required] public Guid? ProjectId { get; set; }

    [Required, StringLength(VBuildingConsts.MaxLengths.Code)]
    public string Code { get; set; } = default!;

    [Required, StringLength(VBuildingConsts.MaxLengths.Name)]
    public string Name { get; set; } = default!;

    [StringLength(VBuildingConsts.MaxLengths.Address)]
    public string? Address { get; set; }

    [Range(0, 200)]
    public int NumberOfFloors { get; set; }

    public bool IsActive { get; set; } = true;
}

// ---------------- Floors ----------------

public class FloorDto : EntityDto<Guid>
{
    public Guid BuildingId { get; set; }
    public string BuildingName { get; set; } = default!;
    public string Name { get; set; } = default!;
    public int Level { get; set; }
    public int ApartmentCount { get; set; }
}

public class CreateUpdateFloorDto
{
    [Required] public Guid BuildingId { get; set; }
    [Required, StringLength(VBuildingConsts.MaxLengths.Name)] public string Name { get; set; } = default!;
    [Range(-10, 200)] public int Level { get; set; }
}

/// <summary>Bulk-creates floors (and apartments) when setting up a building.</summary>
public class GenerateFloorsDto
{
    [Required] public Guid BuildingId { get; set; }
    [Range(-10, 200)] public int FromLevel { get; set; } = 1;
    [Range(-10, 200)] public int ToLevel { get; set; } = 10;

    /// <summary>Apartments per floor; 0 creates floors only.</summary>
    [Range(0, 50)] public int ApartmentsPerFloor { get; set; }

    /// <summary>Apartment code prefix, e.g. "A" produces A01.01, A01.02...</summary>
    [StringLength(10)] public string CodePrefix { get; set; } = "A";
}

public class GenerateFloorsResultDto
{
    public int CreatedCount { get; set; }
    public int SkippedCount { get; set; }
}
