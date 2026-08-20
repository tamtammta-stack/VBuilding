using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using VBuilding.Buildings;
using VBuilding.Localization;
using VBuilding.Permissions;
using VBuilding.Pets;
using VBuilding.Residents;
using VBuilding.Vehicles;
using Volo.Abp.Data;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Guids;
using Volo.Abp.Identity;
using Volo.Abp.MultiTenancy;
using Volo.Abp.PermissionManagement;

namespace VBuilding.Data;

/// <summary>
/// Creates the default roles with their permissions plus demo data (building, floors, apartments, residents, vehicles).
/// Safe to run repeatedly: existing records are skipped.
/// </summary>
public class VBuildingDataSeederContributor : IDataSeedContributor, ITransientDependency
{
    private const string DemoBuildingCode = "BLOCK-A";

    private readonly IdentityRoleManager _roleManager;
    private readonly IIdentityRoleRepository _roleRepository;
    private readonly IPermissionManager _permissionManager;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Floor, Guid> _floorRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Resident, Guid> _residentRepository;
    private readonly IRepository<Vehicle, Guid> _vehicleRepository;
    private readonly IRepository<Pet, Guid> _petRepository;
    private readonly IGuidGenerator _guidGenerator;
    private readonly ICurrentTenant _currentTenant;
    private readonly IStringLocalizer<VBuildingResource> _localizer;

    public ILogger<VBuildingDataSeederContributor> Logger { get; set; }

    public VBuildingDataSeederContributor(
        IdentityRoleManager roleManager,
        IIdentityRoleRepository roleRepository,
        IPermissionManager permissionManager,
        IRepository<Building, Guid> buildingRepository,
        IRepository<Floor, Guid> floorRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Resident, Guid> residentRepository,
        IRepository<Vehicle, Guid> vehicleRepository,
        IRepository<Pet, Guid> petRepository,
        IGuidGenerator guidGenerator,
        ICurrentTenant currentTenant,
        IStringLocalizer<VBuildingResource> localizer)
    {
        _roleManager = roleManager;
        _roleRepository = roleRepository;
        _permissionManager = permissionManager;
        _buildingRepository = buildingRepository;
        _floorRepository = floorRepository;
        _apartmentRepository = apartmentRepository;
        _residentRepository = residentRepository;
        _vehicleRepository = vehicleRepository;
        _petRepository = petRepository;
        _guidGenerator = guidGenerator;
        _currentTenant = currentTenant;
        _localizer = localizer;
        Logger = NullLogger<VBuildingDataSeederContributor>.Instance;
    }

    public async Task SeedAsync(DataSeedContext context)
    {
        using (_currentTenant.Change(context.TenantId))
        {
            await SeedRolesAsync();
            await SeedDemoBuildingAsync();
        }
    }

    // ---------------- Roles & permissions ----------------

    private static readonly (string Name, string[] Permissions)[] RoleDefinitions =
    {
        (VBuildingRoles.Manager, new[]
        {
            VBuildingPermissions.Buildings.Default, VBuildingPermissions.Buildings.Edit,
            VBuildingPermissions.Floors.Default, VBuildingPermissions.Floors.Create,
            VBuildingPermissions.Floors.Edit, VBuildingPermissions.Floors.Delete,
            VBuildingPermissions.Apartments.Default, VBuildingPermissions.Apartments.Create,
            VBuildingPermissions.Apartments.Edit, VBuildingPermissions.Apartments.Delete,
            VBuildingPermissions.Residents.Default, VBuildingPermissions.Residents.Create,
            VBuildingPermissions.Residents.Edit, VBuildingPermissions.Residents.Delete,
            VBuildingPermissions.Residents.ManageAccount,
            VBuildingPermissions.Vehicles.Default, VBuildingPermissions.Vehicles.Create,
            VBuildingPermissions.Vehicles.Edit, VBuildingPermissions.Vehicles.Delete,
            VBuildingPermissions.Pets.Default, VBuildingPermissions.Pets.Manage,
            VBuildingPermissions.Import.Default,
            IdentityPermissions.Users.Default, IdentityPermissions.Users.Create,
            IdentityPermissions.Users.Update, IdentityPermissions.Users.ManagePermissions,
            IdentityPermissions.Roles.Default
        }),

        (VBuildingRoles.Security, new[]
        {
            VBuildingPermissions.Buildings.Default,
            VBuildingPermissions.Apartments.Default,
            VBuildingPermissions.Residents.Default,
            VBuildingPermissions.Vehicles.Default,
            VBuildingPermissions.Pets.Default
        }),

        (VBuildingRoles.Technician, new[]
        {
            VBuildingPermissions.Buildings.Default,
            VBuildingPermissions.Apartments.Default
        }),

        (VBuildingRoles.Resident, new[]
        {
            VBuildingPermissions.Vehicles.Default
        })
    };

    private async Task SeedRolesAsync()
    {
        foreach (var (name, permissions) in RoleDefinitions)
        {
            var role = await _roleRepository.FindByNormalizedNameAsync(name.ToUpperInvariant());
            if (role is null)
            {
                role = new IdentityRole(_guidGenerator.Create(), name, _currentTenant.Id)
                {
                    IsStatic = true,
                    IsPublic = true
                };
                (await _roleManager.CreateAsync(role)).CheckErrors();
                Logger.LogInformation("Created role {Role}", name);
            }

            foreach (var permission in permissions)
                await _permissionManager.SetForRoleAsync(role.Name, permission, true);
        }
    }

    // ---------------- Demo data ----------------

    private async Task SeedDemoBuildingAsync()
    {
        if (await _buildingRepository.AnyAsync(b => b.Code == DemoBuildingCode)) return;

        var building = await _buildingRepository.InsertAsync(
            new Building(_guidGenerator.Create(), _currentTenant.Id, DemoBuildingCode,
                "Block A - Sunrise Residence", "123 Nguyễn Văn Linh, Quận 7, TP.HCM", 3),
            autoSave: true);

        var apartments = new List<Apartment>();

        for (var level = 1; level <= 3; level++)
        {
            var floor = await _floorRepository.InsertAsync(
                new Floor(_guidGenerator.Create(), _currentTenant.Id, building.Id, _localizer["DefaultFloorName", level], level),
                autoSave: true);

            for (var i = 1; i <= 4; i++)
            {
                apartments.Add(new Apartment(_guidGenerator.Create(), _currentTenant.Id, building.Id, floor.Id,
                    $"A{level:00}.{i:00}", 65 + i * 5, i % 3 + 1));
            }
        }

        await _apartmentRepository.InsertManyAsync(apartments, autoSave: true);

        var ordered = apartments.OrderBy(a => a.Code).ToList();
        var residents = new List<Resident>
        {
            NewResident(ordered[0].Id, "Phạm Thị Cư Dân", "0900000001", Gender.Female, ResidentType.Owner, true),
            NewResident(ordered[0].Id, "Trần Minh Khoa", "0901234501", Gender.Male, ResidentType.FamilyMember, false, "Chồng"),
            NewResident(ordered[1].Id, "Lê Hoàng Nam", "0901234502", Gender.Male, ResidentType.Owner, true),
            NewResident(ordered[1].Id, "Nguyễn Thu Hà", "0901234503", Gender.Female, ResidentType.FamilyMember, false, "Vợ"),
            NewResident(ordered[2].Id, "Phan Thị Mai", "0901234504", Gender.Female, ResidentType.Tenant, true)
        };
        await _residentRepository.InsertManyAsync(residents, autoSave: true);

        // Apartment status must match the residents just created.
        ordered[0].SetStatus(ApartmentStatus.Occupied);
        ordered[1].SetStatus(ApartmentStatus.Occupied);
        ordered[2].SetStatus(ApartmentStatus.Renting);
        await _apartmentRepository.UpdateManyAsync(new[] { ordered[0], ordered[1], ordered[2] }, autoSave: true);

        var owner = residents.First(r => r.ApartmentId == ordered[1].Id && r.IsPrimaryContact);

        await _vehicleRepository.InsertManyAsync(new[]
        {
            new Vehicle(_guidGenerator.Create(), _currentTenant.Id, ordered[0].Id, "51F12345", VehicleType.Motorbike)
            {
                Brand = "Honda", Color = "Đen", CardNumber = "RFID-0001"
            },
            new Vehicle(_guidGenerator.Create(), _currentTenant.Id, ordered[1].Id, "51A67890", VehicleType.Car, owner.Id)
            {
                Brand = "Toyota", Color = "Trắng", CardNumber = "RFID-0002",
                ExpiredAt = DateTime.UtcNow.AddMonths(9)
            }
        }, autoSave: true);

        await _petRepository.InsertAsync(
            new Pet(_guidGenerator.Create(), _currentTenant.Id, ordered[1].Id, "Milo", "Chó")
            {
                Breed = "Poodle", Color = "Nâu", VaccinatedAt = DateTime.UtcNow.AddMonths(-2)
            }, autoSave: true);

        Logger.LogInformation("Created demo data for building {Building}", building.Name);
    }

    private Resident NewResident(Guid apartmentId, string fullName, string phone, Gender gender,
        ResidentType type, bool isPrimary, string? relationship = null)
    {
        var resident = new Resident(_guidGenerator.Create(), _currentTenant.Id, apartmentId, fullName, type)
        {
            Phone = phone,
            Gender = gender,
            RelationshipToOwner = relationship,
            MovedInAt = DateTime.UtcNow.AddMonths(-8)
        };
        return resident.SetPrimaryContact(isPrimary);
    }
}
