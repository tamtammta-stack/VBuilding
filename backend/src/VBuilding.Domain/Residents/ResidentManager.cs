using Volo.Abp.Domain.Repositories;
using Volo.Abp.Domain.Services;
using VBuilding.Buildings;

namespace VBuilding.Residents;

/// <summary>
/// Quy tắc quanh nhân khẩu: mỗi căn chỉ một đầu mối liên hệ chính,
/// và trạng thái căn hộ luôn phản ánh đúng số người đang cư trú.
/// </summary>
public class ResidentManager : DomainService
{
    private readonly IRepository<Resident, Guid> _residentRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;

    public ResidentManager(
        IRepository<Resident, Guid> residentRepository,
        IRepository<Apartment, Guid> apartmentRepository)
    {
        _residentRepository = residentRepository;
        _apartmentRepository = apartmentRepository;
    }

    public Resident Create(Guid apartmentId, string fullName, ResidentType type) =>
        new(GuidGenerator.Create(), CurrentTenant.Id, apartmentId, fullName, type);

    /// <summary>Gán cờ liên hệ chính và gỡ cờ của những người còn lại trong cùng căn hộ.</summary>
    public async Task SetPrimaryContactAsync(Resident resident, bool isPrimary)
    {
        resident.SetPrimaryContact(isPrimary);
        if (!isPrimary) return;

        var others = await _residentRepository.GetListAsync(r =>
            r.ApartmentId == resident.ApartmentId && r.Id != resident.Id && r.IsPrimaryContact);

        if (others.Count == 0) return;

        others.ForEach(r => r.SetPrimaryContact(false));
        await _residentRepository.UpdateManyAsync(others);
    }

    /// <summary>Cập nhật lại trạng thái căn hộ sau khi thêm/sửa/xóa/chuyển cư dân.</summary>
    public async Task SyncApartmentStatusAsync(Guid apartmentId)
    {
        var apartment = await _apartmentRepository.FindAsync(apartmentId);
        if (apartment is null) return;

        var actives = await _residentRepository.GetListAsync(r => r.ApartmentId == apartmentId && r.IsActive);

        apartment.SyncStatus(
            hasActiveResident: actives.Count > 0,
            hasTenantResident: actives.Any(r => r.Type == ResidentType.Tenant));

        await _apartmentRepository.UpdateAsync(apartment);
    }
}
