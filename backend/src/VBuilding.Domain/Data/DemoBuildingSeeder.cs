using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using VBuilding.Buildings;
using VBuilding.Localization;
using VBuilding.Pets;
using VBuilding.Residents;
using VBuilding.Vehicles;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Guids;
using Volo.Abp.MultiTenancy;

namespace VBuilding.Data;

/// <summary>
/// One fully populated building so a fresh installation is not an empty shell: floors,
/// apartments, residents, vehicles and pets, plus the invoices and cases that hang off them.
/// </summary>
public class DemoBuildingSeeder : ITransientDependency
{
    private const string DemoProjectCode = "SUNRISE";
    private const string DemoBuildingCode = "BLOCK-A";
    private const int DemoFloorCount = 3;
    private const int DemoApartmentsPerFloor = 4;

    private readonly IRepository<Project, Guid> _projectRepository;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Floor, Guid> _floorRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Resident, Guid> _residentRepository;
    private readonly IRepository<Vehicle, Guid> _vehicleRepository;
    private readonly IRepository<Pet, Guid> _petRepository;
    private readonly DemoBillingSeeder _billingSeeder;
    private readonly DemoCaseSeeder _caseSeeder;
    private readonly IGuidGenerator _guidGenerator;
    private readonly ICurrentTenant _currentTenant;
    private readonly IStringLocalizer<VBuildingResource> _localizer;

    public ILogger<DemoBuildingSeeder> Logger { get; set; }

    public DemoBuildingSeeder(
        IRepository<Project, Guid> projectRepository,
        IRepository<Building, Guid> buildingRepository,
        IRepository<Floor, Guid> floorRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Resident, Guid> residentRepository,
        IRepository<Vehicle, Guid> vehicleRepository,
        IRepository<Pet, Guid> petRepository,
        DemoBillingSeeder billingSeeder,
        DemoCaseSeeder caseSeeder,
        IGuidGenerator guidGenerator,
        ICurrentTenant currentTenant,
        IStringLocalizer<VBuildingResource> localizer)
    {
        _projectRepository = projectRepository;
        _buildingRepository = buildingRepository;
        _floorRepository = floorRepository;
        _apartmentRepository = apartmentRepository;
        _residentRepository = residentRepository;
        _vehicleRepository = vehicleRepository;
        _petRepository = petRepository;
        _billingSeeder = billingSeeder;
        _caseSeeder = caseSeeder;
        _guidGenerator = guidGenerator;
        _currentTenant = currentTenant;
        _localizer = localizer;
        Logger = NullLogger<DemoBuildingSeeder>.Instance;
    }

    public async Task SeedAsync()
    {
        if (await _buildingRepository.AnyAsync(b => b.Code == DemoBuildingCode)) return;

        var project = await _projectRepository.FirstOrDefaultAsync(p => p.Code == DemoProjectCode)
            ?? await _projectRepository.InsertAsync(
                new Project(_guidGenerator.Create(), _currentTenant.Id, DemoProjectCode,
                    "Sunrise Residence", "123 Nguyễn Văn Linh, Quận 7, TP.HCM"),
                autoSave: true);

        var building = await _buildingRepository.InsertAsync(
            new Building(_guidGenerator.Create(), _currentTenant.Id, project.Id, DemoBuildingCode,
                "Block A - Sunrise Residence", "123 Nguyễn Văn Linh, Quận 7, TP.HCM", DemoFloorCount),
            autoSave: true);

        var apartments = await CreateFloorsAndApartmentsAsync(building);
        var ordered = apartments.OrderBy(a => a.Code).ToList();

        var residents = await CreateResidentsAsync(ordered);
        await CreateVehiclesAndPetsAsync(ordered, residents);

        await _billingSeeder.SeedAsync(building, ordered);
        await _caseSeeder.SeedAsync(building, ordered, residents);

        Logger.LogInformation("Created demo data for building {Building}", building.Name);
    }

    // ---------------- helpers ----------------

    private async Task<List<Apartment>> CreateFloorsAndApartmentsAsync(Building building)
    {
        var apartments = new List<Apartment>();

        for (var level = 1; level <= DemoFloorCount; level++)
        {
            var floor = await _floorRepository.InsertAsync(
                new Floor(_guidGenerator.Create(), _currentTenant.Id, building.Id,
                    _localizer["DefaultFloorName", level], level),
                autoSave: true);

            for (var i = 1; i <= DemoApartmentsPerFloor; i++)
            {
                apartments.Add(new Apartment(_guidGenerator.Create(), _currentTenant.Id, building.Id, floor.Id,
                    $"A{level:00}.{i:00}", 65 + i * 5, i % 3 + 1));
            }
        }

        await _apartmentRepository.InsertManyAsync(apartments, autoSave: true);
        return apartments;
    }

    private async Task<List<Resident>> CreateResidentsAsync(List<Apartment> ordered)
    {
        var residents = new List<Resident>
        {
            NewResident(ordered[0].Id, "Phạm Thị Cư Dân", "0900000001", Gender.Female, ResidentType.Owner, true),
            NewResident(ordered[0].Id, "Trần Minh Khoa", "0901234501", Gender.Male, ResidentType.FamilyMember,
                false, "Chồng"),
            NewResident(ordered[1].Id, "Lê Hoàng Nam", "0901234502", Gender.Male, ResidentType.Owner, true),
            NewResident(ordered[1].Id, "Nguyễn Thu Hà", "0901234503", Gender.Female, ResidentType.FamilyMember,
                false, "Vợ"),
            NewResident(ordered[2].Id, "Phan Thị Mai", "0901234504", Gender.Female, ResidentType.Tenant, true)
        };
        await _residentRepository.InsertManyAsync(residents, autoSave: true);

        // Apartment status must match the residents just created.
        ordered[0].SetStatus(ApartmentStatus.Occupied);
        ordered[1].SetStatus(ApartmentStatus.Occupied);
        ordered[2].SetStatus(ApartmentStatus.Renting);
        await _apartmentRepository.UpdateManyAsync(new[] { ordered[0], ordered[1], ordered[2] }, autoSave: true);

        return residents;
    }

    private async Task CreateVehiclesAndPetsAsync(List<Apartment> ordered, List<Resident> residents)
    {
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
                Breed = "Poodle",
                Color = "Nâu",
                VaccinatedAt = DateTime.UtcNow.AddMonths(-2)
            }, autoSave: true);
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
