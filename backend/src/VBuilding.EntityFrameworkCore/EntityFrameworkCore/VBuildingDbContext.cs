using Microsoft.EntityFrameworkCore;
using VBuilding.Buildings;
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
