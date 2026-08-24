using Microsoft.EntityFrameworkCore;
using VBuilding.Billing;
using VBuilding.Buildings;
using VBuilding.Maintenance;
using VBuilding.Pets;
using VBuilding.Residents;
using VBuilding.Vehicles;
using Volo.Abp.Data;
using Volo.Abp.DependencyInjection;
using Volo.Abp.EntityFrameworkCore;
using Volo.Abp.EntityFrameworkCore.Modeling;
using Volo.Abp.FeatureManagement.EntityFrameworkCore;
using Volo.Abp.Identity;
using Volo.Abp.Identity.EntityFrameworkCore;
using Volo.Abp.PermissionManagement.EntityFrameworkCore;
using Volo.Abp.SettingManagement.EntityFrameworkCore;
using Volo.Abp.TenantManagement;
using Volo.Abp.TenantManagement.EntityFrameworkCore;

namespace VBuilding.EntityFrameworkCore;

/// <summary>
/// A single DbContext shared by the business entities and the ABP modules (Identity, PermissionManagement,
/// TenantManagement, FeatureManagement, SettingManagement) so everything lives in one database.
/// ABP applies multi-tenant and soft-delete filters to entities deriving from the matching base classes.
/// </summary>
[ConnectionStringName("Default")]
[ReplaceDbContext(typeof(IIdentityDbContext))]
[ReplaceDbContext(typeof(ITenantManagementDbContext))]
public class VBuildingDbContext :
    AbpDbContext<VBuildingDbContext>,
    IIdentityDbContext,
    ITenantManagementDbContext
{
    // --- Business entities ---
    public DbSet<Building> Buildings { get; set; }
    public DbSet<Floor> Floors { get; set; }
    public DbSet<Apartment> Apartments { get; set; }
    public DbSet<Resident> Residents { get; set; }
    public DbSet<Vehicle> Vehicles { get; set; }
    public DbSet<Pet> Pets { get; set; }

    // --- Billing ---
    public DbSet<FeeType> FeeTypes { get; set; }
    public DbSet<Invoice> Invoices { get; set; }
    public DbSet<InvoiceItem> InvoiceItems { get; set; }
    public DbSet<Payment> Payments { get; set; }

    // --- Maintenance ---
    public DbSet<MaintenanceRequest> MaintenanceRequests { get; set; }
    public DbSet<MaintenanceComment> MaintenanceComments { get; set; }

    // --- Identity (ABP) ---
    public DbSet<IdentityUser> Users { get; set; }
    public DbSet<IdentityRole> Roles { get; set; }
    public DbSet<IdentityClaimType> ClaimTypes { get; set; }
    public DbSet<OrganizationUnit> OrganizationUnits { get; set; }
    public DbSet<IdentitySecurityLog> SecurityLogs { get; set; }
    public DbSet<IdentityLinkUser> LinkUsers { get; set; }
    public DbSet<IdentityUserDelegation> UserDelegations { get; set; }
    public DbSet<IdentitySession> Sessions { get; set; }

    // --- Tenant management (ABP) ---
    public DbSet<Tenant> Tenants { get; set; }
    public DbSet<TenantConnectionString> TenantConnectionStrings { get; set; }

    public VBuildingDbContext(DbContextOptions<VBuildingDbContext> options) : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.ConfigurePermissionManagement();
        builder.ConfigureSettingManagement();
        builder.ConfigureFeatureManagement();
        builder.ConfigureIdentity();
        builder.ConfigureTenantManagement();

        builder.Entity<Building>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "Buildings", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Code).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Name).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.Property(x => x.Address).HasMaxLength(VBuildingConsts.MaxLengths.Address);
            b.HasIndex(x => new { x.TenantId, x.Code }).IsUnique().HasFilter("[IsDeleted] = 0");
        });

        builder.Entity<Floor>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "Floors", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Name).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.HasIndex(x => new { x.BuildingId, x.Level }).IsUnique().HasFilter("[IsDeleted] = 0");
            b.HasOne<Building>().WithMany().HasForeignKey(x => x.BuildingId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Apartment>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "Apartments", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Code).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Area).HasPrecision(10, 2);
            b.HasIndex(x => new { x.BuildingId, x.Code }).IsUnique().HasFilter("[IsDeleted] = 0");
            b.HasOne<Building>().WithMany().HasForeignKey(x => x.BuildingId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Floor>().WithMany().HasForeignKey(x => x.FloorId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Resident>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "Residents", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.FullName).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.Property(x => x.Phone).HasMaxLength(VBuildingConsts.MaxLengths.Phone);
            b.Property(x => x.Email).HasMaxLength(VBuildingConsts.MaxLengths.Email);
            b.Property(x => x.IdentityNumber).HasMaxLength(VBuildingConsts.MaxLengths.Phone);
            b.Property(x => x.RelationshipToOwner).HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Note).HasMaxLength(VBuildingConsts.MaxLengths.Note);
            b.HasIndex(x => new { x.TenantId, x.Phone });
            b.HasIndex(x => x.UserId);
            b.HasOne<Apartment>().WithMany().HasForeignKey(x => x.ApartmentId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Vehicle>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "Vehicles", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.PlateNumber).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.PlateNumber);
            b.Property(x => x.Brand).HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Color).HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.CardNumber).HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Note).HasMaxLength(VBuildingConsts.MaxLengths.Note);
            b.HasIndex(x => new { x.TenantId, x.PlateNumber }).IsUnique().HasFilter("[IsDeleted] = 0");
            b.HasOne<Apartment>().WithMany().HasForeignKey(x => x.ApartmentId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Resident>().WithMany().HasForeignKey(x => x.ResidentId).OnDelete(DeleteBehavior.NoAction);
        });

        builder.Entity<FeeType>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "FeeTypes", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Code).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Name).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.Property(x => x.Unit).HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Note).HasMaxLength(VBuildingConsts.MaxLengths.Note);
            b.Property(x => x.UnitPrice).HasPrecision(18, 2);
            b.HasIndex(x => new { x.TenantId, x.Code }).IsUnique().HasFilter("[IsDeleted] = 0");
        });

        builder.Entity<Invoice>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "Invoices", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Code).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Note).HasMaxLength(VBuildingConsts.MaxLengths.Note);
            b.Property(x => x.TotalAmount).HasPrecision(18, 2);
            b.Property(x => x.PaidAmount).HasPrecision(18, 2);
            b.Ignore(x => x.Outstanding);

            // One invoice per apartment per period keeps re-running the generator safe.
            b.HasIndex(x => new { x.ApartmentId, x.PeriodYear, x.PeriodMonth })
                .IsUnique().HasFilter("[IsDeleted] = 0");
            b.HasIndex(x => new { x.BuildingId, x.Status });

            b.HasOne<Building>().WithMany().HasForeignKey(x => x.BuildingId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Apartment>().WithMany().HasForeignKey(x => x.ApartmentId).OnDelete(DeleteBehavior.Restrict);
            b.HasMany(x => x.Items).WithOne().HasForeignKey(x => x.InvoiceId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<InvoiceItem>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "InvoiceItems", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Description).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.Property(x => x.Quantity).HasPrecision(18, 2);
            b.Property(x => x.UnitPrice).HasPrecision(18, 2);
            b.Property(x => x.Amount).HasPrecision(18, 2);
            b.HasOne<FeeType>().WithMany().HasForeignKey(x => x.FeeTypeId).OnDelete(DeleteBehavior.Restrict);
        });

        builder.Entity<Payment>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "Payments", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Amount).HasPrecision(18, 2);
            b.Property(x => x.Reference).HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Note).HasMaxLength(VBuildingConsts.MaxLengths.Note);
            b.HasIndex(x => x.InvoiceId);
            b.HasOne<Invoice>().WithMany().HasForeignKey(x => x.InvoiceId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<MaintenanceRequest>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "MaintenanceRequests", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Code).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Title).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.Property(x => x.Description).HasMaxLength(2000);
            b.Property(x => x.Resolution).HasMaxLength(2000);
            b.Ignore(x => x.IsOverdue);

            b.HasIndex(x => new { x.TenantId, x.Code }).IsUnique().HasFilter("[IsDeleted] = 0");
            b.HasIndex(x => new { x.BuildingId, x.Status });

            b.HasOne<Building>().WithMany().HasForeignKey(x => x.BuildingId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Apartment>().WithMany().HasForeignKey(x => x.ApartmentId).OnDelete(DeleteBehavior.NoAction);
            b.HasOne<Floor>().WithMany().HasForeignKey(x => x.FloorId).OnDelete(DeleteBehavior.NoAction);
            b.HasMany(x => x.Comments).WithOne().HasForeignKey(x => x.RequestId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<MaintenanceComment>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "MaintenanceComments", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Content).IsRequired().HasMaxLength(2000);
            b.HasIndex(x => x.RequestId);
        });

        builder.Entity<Pet>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "Pets", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Name).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.Property(x => x.Species).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Breed).HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Color).HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Note).HasMaxLength(VBuildingConsts.MaxLengths.Note);
            b.HasOne<Apartment>().WithMany().HasForeignKey(x => x.ApartmentId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
