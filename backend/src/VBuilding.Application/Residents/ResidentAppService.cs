using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using VBuilding.Buildings;
using VBuilding.Permissions;
using VBuilding.Residents.Dtos;
using Volo.Abp;
using Volo.Abp.Application.Dtos;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Identity;

namespace VBuilding.Residents;

[Authorize(VBuildingPermissions.Residents.Default)]
public class ResidentAppService : VBuildingAppService
{
    private readonly IRepository<Resident, Guid> _residentRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Vehicles.Vehicle, Guid> _vehicleRepository;
    private readonly IRepository<IdentityUser, Guid> _userRepository;
    private readonly ResidentManager _residentManager;
    private readonly IdentityUserManager _userManager;

    public ResidentAppService(
        IRepository<Resident, Guid> residentRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Building, Guid> buildingRepository,
        IRepository<Vehicles.Vehicle, Guid> vehicleRepository,
        IRepository<IdentityUser, Guid> userRepository,
        ResidentManager residentManager,
        IdentityUserManager userManager)
    {
        _residentRepository = residentRepository;
        _apartmentRepository = apartmentRepository;
        _buildingRepository = buildingRepository;
        _vehicleRepository = vehicleRepository;
        _userRepository = userRepository;
        _residentManager = residentManager;
        _userManager = userManager;
    }

    public async Task<PagedResultDto<ResidentDto>> GetListAsync(GetResidentListDto input)
    {
        var query = await BuildQueryAsync(input);

        var totalCount = await AsyncExecuter.CountAsync(query);
        var items = await AsyncExecuter.ToListAsync(
            query.OrderBy(x => x.ApartmentCode)
                .ThenByDescending(x => x.IsPrimaryContact)
                .ThenBy(x => x.FullName)
                .Skip(input.SkipCount)
                .Take(input.MaxResultCount));

        return new PagedResultDto<ResidentDto>(totalCount, items);
    }

    public async Task<ResidentDto> GetAsync(Guid id)
    {
        var query = await BuildQueryAsync(new GetResidentListDto());
        return await AsyncExecuter.FirstOrDefaultAsync(query.Where(x => x.Id == id))
               ?? throw new Volo.Abp.Domain.Entities.EntityNotFoundException(typeof(Resident), id);
    }

    [Authorize(VBuildingPermissions.Residents.Create)]
    public async Task<ResidentDto> CreateAsync(CreateUpdateResidentDto input)
    {
        var apartment = await _apartmentRepository.GetAsync(input.ApartmentId);

        var resident = _residentManager.Create(apartment.Id, input.FullName, input.Type);
        MapToEntity(input, resident);

        await _residentRepository.InsertAsync(resident, autoSave: true);
        await _residentManager.SetPrimaryContactAsync(resident, input.IsPrimaryContact);
        await _residentRepository.UpdateAsync(resident, autoSave: true);
        await _residentManager.SyncApartmentStatusAsync(apartment.Id);

        return await GetAsync(resident.Id);
    }

    [Authorize(VBuildingPermissions.Residents.Edit)]
    public async Task<ResidentDto> UpdateAsync(Guid id, CreateUpdateResidentDto input)
    {
        var resident = await _residentRepository.GetAsync(id);
        var previousApartmentId = resident.ApartmentId;

        // Residents may be moved to another apartment.
        var apartment = await _apartmentRepository.GetAsync(input.ApartmentId);
        resident.MoveToApartment(apartment.Id).SetFullName(input.FullName);
        MapToEntity(input, resident);

        await _residentManager.SetPrimaryContactAsync(resident, input.IsPrimaryContact);
        await _residentRepository.UpdateAsync(resident, autoSave: true);

        await _residentManager.SyncApartmentStatusAsync(apartment.Id);
        if (previousApartmentId != apartment.Id)
            await _residentManager.SyncApartmentStatusAsync(previousApartmentId);

        return await GetAsync(resident.Id);
    }

    [Authorize(VBuildingPermissions.Residents.Delete)]
    public async Task DeleteAsync(Guid id)
    {
        var resident = await _residentRepository.GetAsync(id);

        if (await _vehicleRepository.AnyAsync(v => v.ResidentId == id))
            throw new BusinessException(VBuildingDomainErrorCodes.ResidentOwnsVehicle);

        var apartmentId = resident.ApartmentId;
        await _residentRepository.DeleteAsync(resident, autoSave: true);
        await _residentManager.SyncApartmentStatusAsync(apartmentId);
    }

    /// <summary>
    /// Creates a resident-app login, assigns the "resident" role and forces a password change on first sign-in.
    ///
    /// No plan check sits here on purpose. The account this creates always holds the resident role
    /// and nothing else, and the staff-account limit counts only accounts holding some other role
    /// — a workspace is sold on the size of the team running it, not on the number of people
    /// living in the building. Charging per resident would give a management board a reason to
    /// keep residents off the system, which is the opposite of what the product is for. The
    /// enforcement lives where non-resident accounts are actually born: accepting an invitation.
    /// </summary>
    [Authorize(VBuildingPermissions.Residents.ManageAccount)]
    public async Task<Guid> CreateAccountAsync(Guid id, CreateResidentAccountDto input)
    {
        var resident = await _residentRepository.GetAsync(id);
        if (resident.UserId is not null)
            throw new BusinessException(VBuildingDomainErrorCodes.ResidentAlreadyHasAccount);

        var user = new IdentityUser(GuidGenerator.Create(), input.UserName.Trim(),
            resident.Email ?? $"{input.UserName.Trim()}@resident.local", CurrentTenant.Id)
        {
            Name = resident.FullName
        };
        // IdentityUser.PhoneNumber is limited to 16 characters, shorter than our own column.
        if (!resident.Phone.IsNullOrWhiteSpace())
        {
            var phone = resident.Phone!.Length > 16 ? resident.Phone![..16] : resident.Phone!;
            user.SetPhoneNumber(phone, confirmed: false);
        }
        user.SetShouldChangePasswordOnNextLogin(true);

        (await _userManager.CreateAsync(user, input.Password)).CheckErrors();
        (await _userManager.AddToRoleAsync(user, VBuildingRoles.Resident)).CheckErrors();

        resident.LinkUser(user.Id);
        await _residentRepository.UpdateAsync(resident, autoSave: true);

        return user.Id;
    }

    // ---------------- helpers ----------------

    private static void MapToEntity(CreateUpdateResidentDto input, Resident resident)
    {
        resident.SetFullName(input.FullName);
        resident.Phone = input.Phone;
        resident.Email = input.Email;
        resident.IdentityNumber = input.IdentityNumber;
        resident.DateOfBirth = input.DateOfBirth;
        resident.Gender = input.Gender;
        resident.Type = input.Type;
        resident.RelationshipToOwner = input.RelationshipToOwner;
        resident.MovedInAt = input.MovedInAt;
        resident.MovedOutAt = input.MovedOutAt;
        resident.Note = input.Note;
        resident.IsActive = input.IsActive;
    }

    private async Task<IQueryable<ResidentDto>> BuildQueryAsync(GetResidentListDto input)
    {
        var residents = await _residentRepository.GetQueryableAsync();
        var apartments = await _apartmentRepository.GetQueryableAsync();
        var buildings = await _buildingRepository.GetQueryableAsync();
        var users = await _userRepository.GetQueryableAsync();

        if (input.ApartmentId is { } apartmentId) residents = residents.Where(r => r.ApartmentId == apartmentId);
        if (input.Type is { } type) residents = residents.Where(r => r.Type == type);
        if (input.IsActive is { } isActive) residents = residents.Where(r => r.IsActive == isActive);

        if (input.BuildingId is { } buildingId)
            apartments = apartments.Where(a => a.BuildingId == buildingId);

        if (!input.Filter.IsNullOrWhiteSpace())
        {
            var filter = input.Filter!.Trim();
            residents = residents.Where(r =>
                r.FullName.Contains(filter) ||
                (r.Phone != null && r.Phone.Contains(filter)) ||
                (r.IdentityNumber != null && r.IdentityNumber.Contains(filter)) ||
                apartments.Any(a => a.Id == r.ApartmentId && a.Code.Contains(filter)));
        }

        return from resident in residents
               join apartment in apartments on resident.ApartmentId equals apartment.Id
               join building in buildings on apartment.BuildingId equals building.Id
               select new ResidentDto
               {
                   Id = resident.Id,
                   ApartmentId = apartment.Id,
                   ApartmentCode = apartment.Code,
                   BuildingId = building.Id,
                   BuildingName = building.Name,
                   UserId = resident.UserId,
                   UserName = users.Where(u => u.Id == resident.UserId)
                       .Select(u => u.UserName).FirstOrDefault(),
                   FullName = resident.FullName,
                   Phone = resident.Phone,
                   Email = resident.Email,
                   IdentityNumber = resident.IdentityNumber,
                   DateOfBirth = resident.DateOfBirth,
                   Gender = resident.Gender,
                   Type = resident.Type,
                   RelationshipToOwner = resident.RelationshipToOwner,
                   IsPrimaryContact = resident.IsPrimaryContact,
                   MovedInAt = resident.MovedInAt,
                   MovedOutAt = resident.MovedOutAt,
                   Note = resident.Note,
                   IsActive = resident.IsActive
               };
    }
}
