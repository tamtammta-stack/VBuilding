using System.ComponentModel.DataAnnotations;
using Volo.Abp.Application.Dtos;

namespace VBuilding.Buildings.Dtos;

public class ProjectDto : AuditedEntityDto<Guid>
{
    public string Code { get; set; } = default!;
    public string Name { get; set; } = default!;
    public string? Address { get; set; }
    public bool IsActive { get; set; }
    public int BuildingCount { get; set; }
    public int ApartmentCount { get; set; }
}

public class CreateUpdateProjectDto
{
    [Required, StringLength(VBuildingConsts.MaxLengths.Code)]
    public string Code { get; set; } = default!;

    [Required, StringLength(VBuildingConsts.MaxLengths.Name)]
    public string Name { get; set; } = default!;

    [StringLength(VBuildingConsts.MaxLengths.Address)]
    public string? Address { get; set; }

    public bool IsActive { get; set; } = true;
}
