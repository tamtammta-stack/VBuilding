using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Residents;

/// <summary>A person registered to an apartment. May be linked to an IdentityUser to sign in to the resident app.</summary>
public class Resident : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid ApartmentId { get; private set; }

    /// <summary>Id of the Volo.Abp.Identity.IdentityUser; null when no account has been issued yet.</summary>
    public Guid? UserId { get; private set; }

    public string FullName { get; private set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? IdentityNumber { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public Gender Gender { get; set; } = Gender.Unknown;

    public ResidentType Type { get; set; } = ResidentType.Owner;
    public string? RelationshipToOwner { get; set; }

    /// <summary>Primary contact of the apartment; exactly one per apartment.</summary>
    public bool IsPrimaryContact { get; private set; }

    public DateTime? MovedInAt { get; set; }
    public DateTime? MovedOutAt { get; set; }
    public string? Note { get; set; }
    public bool IsActive { get; set; } = true;

    private Resident()
    {
    }

    public Resident(Guid id, Guid? tenantId, Guid apartmentId, string fullName,
        ResidentType type = ResidentType.Owner) : base(id)
    {
        TenantId = tenantId;
        ApartmentId = apartmentId;
        Type = type;
        SetFullName(fullName);
    }

    public Resident SetFullName(string fullName)
    {
        FullName = Check.NotNullOrWhiteSpace(fullName, nameof(fullName), VBuildingConsts.MaxLengths.Name).Trim();
        return this;
    }

    public Resident MoveToApartment(Guid apartmentId)
    {
        ApartmentId = apartmentId;
        return this;
    }

    public Resident SetPrimaryContact(bool isPrimary)
    {
        IsPrimaryContact = isPrimary;
        return this;
    }

    public Resident LinkUser(Guid userId)
    {
        UserId = userId;
        return this;
    }
}
