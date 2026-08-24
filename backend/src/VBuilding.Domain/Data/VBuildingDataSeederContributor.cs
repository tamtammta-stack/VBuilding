using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Localization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using VBuilding.Billing;
using VBuilding.Buildings;
using VBuilding.Maintenance;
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
    private readonly IIdentityUserRepository _userRepository;
    private readonly IPermissionManager _permissionManager;
    private readonly IRepository<Building, Guid> _buildingRepository;
    private readonly IRepository<Floor, Guid> _floorRepository;
    private readonly IRepository<Apartment, Guid> _apartmentRepository;
    private readonly IRepository<Resident, Guid> _residentRepository;
    private readonly IRepository<Vehicle, Guid> _vehicleRepository;
    private readonly IRepository<Pet, Guid> _petRepository;
    private readonly IRepository<FeeType, Guid> _feeTypeRepository;
    private readonly IRepository<Invoice, Guid> _invoiceRepository;
    private readonly IRepository<Payment, Guid> _paymentRepository;
    private readonly IRepository<MaintenanceRequest, Guid> _maintenanceRepository;
    private readonly IGuidGenerator _guidGenerator;
    private readonly ICurrentTenant _currentTenant;
    private readonly IStringLocalizer<VBuildingResource> _localizer;

    public ILogger<VBuildingDataSeederContributor> Logger { get; set; }

    public VBuildingDataSeederContributor(
        IdentityRoleManager roleManager,
        IIdentityRoleRepository roleRepository,
        IIdentityUserRepository userRepository,
        IPermissionManager permissionManager,
        IRepository<Building, Guid> buildingRepository,
        IRepository<Floor, Guid> floorRepository,
        IRepository<Apartment, Guid> apartmentRepository,
        IRepository<Resident, Guid> residentRepository,
        IRepository<Vehicle, Guid> vehicleRepository,
        IRepository<Pet, Guid> petRepository,
        IRepository<FeeType, Guid> feeTypeRepository,
        IRepository<Invoice, Guid> invoiceRepository,
        IRepository<Payment, Guid> paymentRepository,
        IRepository<MaintenanceRequest, Guid> maintenanceRepository,
        IGuidGenerator guidGenerator,
        ICurrentTenant currentTenant,
        IStringLocalizer<VBuildingResource> localizer)
    {
        _roleManager = roleManager;
        _roleRepository = roleRepository;
        _userRepository = userRepository;
        _permissionManager = permissionManager;
        _buildingRepository = buildingRepository;
        _floorRepository = floorRepository;
        _apartmentRepository = apartmentRepository;
        _residentRepository = residentRepository;
        _vehicleRepository = vehicleRepository;
        _petRepository = petRepository;
        _feeTypeRepository = feeTypeRepository;
        _invoiceRepository = invoiceRepository;
        _paymentRepository = paymentRepository;
        _maintenanceRepository = maintenanceRepository;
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
            // Fee types must exist before the demo building, because seeding the
            // building also creates its invoices.
            await SeedFeeTypesAsync();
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
            VBuildingPermissions.FeeTypes.Default, VBuildingPermissions.FeeTypes.Create,
            VBuildingPermissions.FeeTypes.Edit, VBuildingPermissions.FeeTypes.Delete,
            VBuildingPermissions.Invoices.Default, VBuildingPermissions.Invoices.Create,
            VBuildingPermissions.Invoices.Edit, VBuildingPermissions.Invoices.Delete,
            VBuildingPermissions.Invoices.Generate, VBuildingPermissions.Invoices.Collect,
            VBuildingPermissions.MaintenanceRequests.Default, VBuildingPermissions.MaintenanceRequests.Create,
            VBuildingPermissions.MaintenanceRequests.Edit, VBuildingPermissions.MaintenanceRequests.Delete,
            VBuildingPermissions.MaintenanceRequests.Assign, VBuildingPermissions.MaintenanceRequests.Process,
            VBuildingPermissions.Reports.Default, VBuildingPermissions.Reports.Export,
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
            VBuildingPermissions.Pets.Default,
            VBuildingPermissions.MaintenanceRequests.Default, VBuildingPermissions.MaintenanceRequests.Create
        }),

        (VBuildingRoles.Technician, new[]
        {
            VBuildingPermissions.Buildings.Default,
            VBuildingPermissions.Apartments.Default,
            VBuildingPermissions.MaintenanceRequests.Default,
            VBuildingPermissions.MaintenanceRequests.Process
        }),

        (VBuildingRoles.Resident, new[]
        {
            VBuildingPermissions.Vehicles.Default,
            VBuildingPermissions.Invoices.Default,
            VBuildingPermissions.MaintenanceRequests.Default,
            VBuildingPermissions.MaintenanceRequests.Create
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

        await SeedInvoicesAsync(building, ordered);
        await SeedMaintenanceAsync(building, ordered);

        Logger.LogInformation("Created demo data for building {Building}", building.Name);
    }

    // ---------------- billing & maintenance demo ----------------

    private static readonly (string Code, string Name, FeeCalculation Calculation, decimal UnitPrice, string Unit)[]
        FeeTypeDefinitions =
        {
            ("MGMT", "Phí quản lý", FeeCalculation.PerSquareMeter, 12_000, "VND/m²"),
            ("PARK", "Phí gửi xe", FeeCalculation.PerVehicle, 1_200_000, "VND/xe"),
            ("WATER", "Phí nước", FeeCalculation.PerResident, 90_000, "VND/người"),
            ("SERVICE", "Phí tiện ích chung", FeeCalculation.Fixed, 50_000, "VND")
        };

    private async Task SeedFeeTypesAsync()
    {
        if (await _feeTypeRepository.AnyAsync()) return;

        var feeTypes = FeeTypeDefinitions
            .Select(definition => new FeeType(_guidGenerator.Create(), _currentTenant.Id,
                definition.Code, definition.Name, definition.Calculation, definition.UnitPrice)
            {
                Unit = definition.Unit
            })
            .ToList();

        await _feeTypeRepository.InsertManyAsync(feeTypes, autoSave: true);
        Logger.LogInformation("Created {Count} fee types", feeTypes.Count);
    }

    /// <summary>
    /// Six months of invoices so the charts and collection rates have something to show.
    /// Older periods are settled, the two most recent ones are only partly collected.
    /// </summary>
    private async Task SeedInvoicesAsync(Building building, List<Apartment> apartments)
    {
        if (await _invoiceRepository.AnyAsync()) return;

        var feeTypes = await _feeTypeRepository.GetListAsync();
        if (feeTypes.Count == 0) return;

        var invoices = new List<Invoice>();
        var payments = new List<Payment>();
        var today = DateTime.UtcNow;

        for (var offset = 5; offset >= 0; offset--)
        {
            var period = new DateTime(today.Year, today.Month, 1).AddMonths(-offset);
            var issueDate = period;
            var dueDate = period.AddDays(15);

            foreach (var (apartment, index) in apartments.Select((a, i) => (a, i)))
            {
                var invoice = new Invoice(_guidGenerator.Create(), _currentTenant.Id, building.Id, apartment.Id,
                    $"{building.Code}-{apartment.Code}-{period:yyyyMM}", period.Year, period.Month,
                    issueDate, dueDate);

                foreach (var feeType in feeTypes)
                {
                    var quantity = feeType.Calculation switch
                    {
                        FeeCalculation.PerSquareMeter => apartment.Area,
                        FeeCalculation.PerVehicle => index % 3 == 0 ? 1 : 0,
                        FeeCalculation.PerResident => index % 4 == 0 ? 3 : 2,
                        _ => 1
                    };

                    if (quantity <= 0) continue;
                    invoice.AddItem(_guidGenerator.Create(), feeType.Id, feeType.Name, quantity, feeType.UnitPrice);
                }

                invoice.Issue();

                // Everything older than two months is paid; recent periods are mixed.
                var isSettled = offset >= 2 || (offset == 1 && index % 4 != 0) || (offset == 0 && index % 3 == 0);
                if (isSettled)
                {
                    invoice.ApplyPayment(invoice.TotalAmount);
                    payments.Add(new Payment(_guidGenerator.Create(), _currentTenant.Id, invoice.Id,
                        invoice.TotalAmount, dueDate.AddDays(-3), PaymentMethod.BankTransfer)
                    {
                        Reference = $"FT{period:yyMM}{index:00}"
                    });
                }
                else if (offset == 0 && index % 5 == 0)
                {
                    var half = Math.Round(invoice.TotalAmount / 2, 0);
                    invoice.ApplyPayment(half);
                    payments.Add(new Payment(_guidGenerator.Create(), _currentTenant.Id, invoice.Id,
                        half, today.AddDays(-2), PaymentMethod.QrCode));
                }

                invoice.RefreshStatus(today);
                invoices.Add(invoice);
            }
        }

        await _invoiceRepository.InsertManyAsync(invoices, autoSave: true);
        await _paymentRepository.InsertManyAsync(payments, autoSave: true);
        Logger.LogInformation("Created {Count} demo invoices", invoices.Count);
    }

    private async Task SeedMaintenanceAsync(Building building, List<Apartment> apartments)
    {
        if (await _maintenanceRepository.AnyAsync()) return;

        var samples = new (string Title, MaintenanceCategory Category, MaintenancePriority Priority,
            MaintenanceStatus Status, int ApartmentIndex, int DaysAgo)[]
            {
                ("Rò rỉ nước nhà vệ sinh", MaintenanceCategory.Water, MaintenancePriority.High,
                    MaintenanceStatus.InProgress, 0, 2),
                ("Đèn hành lang không sáng", MaintenanceCategory.Electricity, MaintenancePriority.Normal,
                    MaintenanceStatus.New, 1, 4),
                ("Điều hòa không lạnh", MaintenanceCategory.AirConditioning, MaintenancePriority.High,
                    MaintenanceStatus.Completed, 2, 12),
                ("Thang máy phát ra tiếng kêu", MaintenanceCategory.Elevator, MaintenancePriority.Urgent,
                    MaintenanceStatus.InProgress, 0, 1),
                ("Cửa sổ kẹt, khó đóng mở", MaintenanceCategory.Other, MaintenancePriority.Low,
                    MaintenanceStatus.Completed, 1, 20),
                ("Ổ cắm điện bị lỏng", MaintenanceCategory.Electricity, MaintenancePriority.Normal,
                    MaintenanceStatus.Assigned, 2, 6),
                ("Kiểm tra bình chữa cháy tầng 2", MaintenanceCategory.FireSafety, MaintenancePriority.Normal,
                    MaintenanceStatus.New, 1, 9),
                ("Vệ sinh khu vực sảnh", MaintenanceCategory.Cleaning, MaintenancePriority.Low,
                    MaintenanceStatus.Closed, 0, 25)
            };

        // Tickets are assigned to the admin account so the board shows a real name.
        var assignee = await _userRepository.FindByNormalizedUserNameAsync("ADMIN");
        var requests = new List<MaintenanceRequest>();
        var index = 1;

        foreach (var sample in samples)
        {
            var createdAt = DateTime.UtcNow.AddDays(-sample.DaysAgo);
            var apartment = apartments.ElementAtOrDefault(sample.ApartmentIndex);

            var request = new MaintenanceRequest(_guidGenerator.Create(), _currentTenant.Id, building.Id,
                $"MT-{building.Code}-{createdAt:yyMM}-{index:000}", sample.Title,
                sample.Category, sample.Priority, createdAt)
            {
                ApartmentId = apartment?.Id,
                FloorId = apartment?.FloorId,
                Description = sample.Title,
                // Back-date the ticket so the SLA figures in the report look realistic.
                CreationTime = createdAt
            };

            if (sample.Status is not MaintenanceStatus.New && assignee is not null)
            {
                // Assigning first keeps the entity rules happy before the status is moved on.
                request.AssignTo(assignee.Id);
                request.ChangeStatus(sample.Status,
                    sample.Status is MaintenanceStatus.Completed or MaintenanceStatus.Closed
                        ? "Đã kiểm tra và xử lý xong."
                        : null);
            }

            requests.Add(request);
            index++;
        }

        await _maintenanceRepository.InsertManyAsync(requests, autoSave: true);
        Logger.LogInformation("Created {Count} demo maintenance requests", requests.Count);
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
