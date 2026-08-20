using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Residents;

/// <summary>Nhân khẩu gắn với căn hộ. Có thể liên kết tới một IdentityUser để đăng nhập app cư dân.</summary>
public class Resident : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid ApartmentId { get; private set; }

    /// <summary>Id của Volo.Abp.Identity.IdentityUser, null nếu chưa cấp tài khoản.</summary>
    public Guid? UserId { get; private set; }

    public string FullName { get; private set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? IdentityNumber { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public Gender Gender { get; set; } = Gender.Unknown;

    public ResidentType Type { get; set; } = ResidentType.Owner;
    public string? RelationshipToOwner { get; set; }

    /// <summary>Đầu mối liên hệ chính của căn hộ — mỗi căn chỉ có một người.</summary>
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
