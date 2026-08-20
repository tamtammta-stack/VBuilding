using System.ComponentModel.DataAnnotations;
using Volo.Abp.Application.Dtos;

namespace VBuilding.Residents.Dtos;

public class ResidentDto : EntityDto<Guid>
{
    public Guid ApartmentId { get; set; }
    public string ApartmentCode { get; set; } = default!;
    public Guid BuildingId { get; set; }
    public string BuildingName { get; set; } = default!;

    public Guid? UserId { get; set; }
    public string? UserName { get; set; }

    public string FullName { get; set; } = default!;
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? IdentityNumber { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public Gender Gender { get; set; }
    public ResidentType Type { get; set; }
    public string? RelationshipToOwner { get; set; }
    public bool IsPrimaryContact { get; set; }
    public DateTime? MovedInAt { get; set; }
    public DateTime? MovedOutAt { get; set; }
    public string? Note { get; set; }
    public bool IsActive { get; set; }
}

public class CreateUpdateResidentDto
{
    [Required] public Guid ApartmentId { get; set; }
    [Required, StringLength(VBuildingConsts.MaxLengths.Name)] public string FullName { get; set; } = default!;
    [StringLength(VBuildingConsts.MaxLengths.Phone)] public string? Phone { get; set; }
    [EmailAddress, StringLength(VBuildingConsts.MaxLengths.Email)] public string? Email { get; set; }
    [StringLength(VBuildingConsts.MaxLengths.Phone)] public string? IdentityNumber { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public Gender Gender { get; set; } = Gender.Unknown;
    public ResidentType Type { get; set; } = ResidentType.Owner;
    [StringLength(VBuildingConsts.MaxLengths.Code)] public string? RelationshipToOwner { get; set; }
    public bool IsPrimaryContact { get; set; }
    public DateTime? MovedInAt { get; set; }
    public DateTime? MovedOutAt { get; set; }
    [StringLength(VBuildingConsts.MaxLengths.Note)] public string? Note { get; set; }
    public bool IsActive { get; set; } = true;
}

public class GetResidentListDto : PagedAndSortedResultRequestDto
{
    public Guid? BuildingId { get; set; }
    public Guid? ApartmentId { get; set; }
    public ResidentType? Type { get; set; }
    public bool? IsActive { get; set; }

    /// <summary>Search by name, phone number, national id or apartment code.</summary>
    public string? Filter { get; set; }
}

/// <summary>Creates a resident-app login for a person.</summary>
public class CreateResidentAccountDto
{
    [Required, StringLength(64, MinimumLength = 3)] public string UserName { get; set; } = default!;
    [Required, StringLength(128, MinimumLength = 6)] public string Password { get; set; } = default!;
}
