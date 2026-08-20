using Volo.Abp;
using Volo.Abp.Domain.Entities.Auditing;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Pets;

/// <summary>Pet registered to an apartment (for house rules, fees and safety management).</summary>
public class Pet : FullAuditedAggregateRoot<Guid>, IMultiTenant
{
    public Guid? TenantId { get; set; }
    public Guid ApartmentId { get; private set; }

    public string Name { get; private set; }
    public string Species { get; private set; }
    public string? Breed { get; set; }
    public string? Color { get; set; }
    public DateTime? VaccinatedAt { get; set; }
    public bool IsActive { get; set; } = true;
    public string? Note { get; set; }

    private Pet()
    {
    }

    public Pet(Guid id, Guid? tenantId, Guid apartmentId, string name, string species) : base(id)
    {
        TenantId = tenantId;
        ApartmentId = apartmentId;
        Name = Check.NotNullOrWhiteSpace(name, nameof(name), VBuildingConsts.MaxLengths.Name).Trim();
        Species = Check.NotNullOrWhiteSpace(species, nameof(species), VBuildingConsts.MaxLengths.Code).Trim();
    }
}
