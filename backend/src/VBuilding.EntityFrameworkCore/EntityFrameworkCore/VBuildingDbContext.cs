using Microsoft.EntityFrameworkCore;
using VBuilding.Billing;
using VBuilding.Buildings;
using VBuilding.Cases;
using VBuilding.Invitations;
using VBuilding.Permissions;
using VBuilding.Pets;
using VBuilding.Plans;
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
public partial class VBuildingDbContext :
    AbpDbContext<VBuildingDbContext>,
    IIdentityDbContext,
    ITenantManagementDbContext
{
    // --- Business entities ---
    public DbSet<Project> Projects { get; set; }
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

    // --- Cases (vụ việc) ---
    public DbSet<IssueGroup> IssueGroups { get; set; }
    public DbSet<Case> Cases { get; set; }
    public DbSet<CaseNote> CaseNotes { get; set; }
    public DbSet<CaseAttachment> CaseAttachments { get; set; }
    public DbSet<CaseEtaChange> CaseEtaChanges { get; set; }
    public DbSet<CaseTimelineEntry> CaseTimelineEntries { get; set; }

    // --- Onboarding ---
    public DbSet<UserInvitation> UserInvitations { get; set; }

    // --- Subscription plans (host level, never per tenant) ---
    public DbSet<Plan> Plans { get; set; }
    public DbSet<PlanFeature> PlanFeatures { get; set; }
    public DbSet<TenantPlan> TenantPlans { get; set; }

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
    public DbSet<PermissionChangeLog> PermissionChangeLogs { get; set; }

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

        builder.Entity<Project>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "Projects", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Code).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Name).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.Property(x => x.Address).HasMaxLength(VBuildingConsts.MaxLengths.Address);
            b.HasIndex(x => new { x.TenantId, x.Code }).IsUnique().HasFilter("[IsDeleted] = 0");
        });

        builder.Entity<Building>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "Buildings", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Code).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Name).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.Property(x => x.Address).HasMaxLength(VBuildingConsts.MaxLengths.Address);
            b.HasIndex(x => new { x.TenantId, x.Code }).IsUnique().HasFilter("[IsDeleted] = 0");
            b.HasOne<Project>().WithMany().HasForeignKey(x => x.ProjectId).OnDelete(DeleteBehavior.Restrict);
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
            b.Ignore(x => x.IsOccupied);
            // Four plain columns rather than a table of cards: the counts are all reception keeps.
            b.ComplexProperty(x => x.Cards, cards =>
            {
                cards.Property(c => c.Elevator).HasColumnName("ElevatorCards");
                cards.Property(c => c.Car).HasColumnName("CarCards");
                cards.Property(c => c.Motorbike).HasColumnName("MotorbikeCards");
                cards.Property(c => c.Bicycle).HasColumnName("BicycleCards");
            });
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
            b.Property(x => x.OwnerName).HasMaxLength(VBuildingConsts.MaxLengths.Name);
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

        builder.Entity<IssueGroup>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "IssueGroups", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Code).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Name).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.HasIndex(x => new { x.TenantId, x.Code }).IsUnique().HasFilter("[IsDeleted] = 0");
        });

        builder.Entity<PermissionChangeLog>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "PermissionChangeLogs", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.TargetKey).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.Property(x => x.TargetName).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.Property(x => x.ItemName).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            // Read newest-first per workspace, and per role or user when the screen is filtered.
            b.HasIndex(x => new { x.TenantId, x.CreationTime });
            b.HasIndex(x => new { x.TenantId, x.TargetKey });
        });

        builder.Entity<Case>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "Cases", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Code).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.LocationText).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Address);
            b.Property(x => x.Content).IsRequired().HasMaxLength(VBuildingConsts.Cases.MaxTextLength);
            b.Property(x => x.Cause).HasMaxLength(VBuildingConsts.Cases.MaxTextLength);
            b.Property(x => x.HandlingMethod).HasMaxLength(VBuildingConsts.Cases.MaxTextLength);
            b.Property(x => x.FinalResult).HasMaxLength(VBuildingConsts.Cases.MaxTextLength);
            b.Property(x => x.EmergencyNote).HasMaxLength(VBuildingConsts.Cases.MaxTextLength);

            // Computed from the current time; there is nothing to persist and nothing to translate.
            b.Ignore(x => x.IsSlaBreached);
            b.Ignore(x => x.IsEtaBreached);
            b.Ignore(x => x.IsUpdateOverdue);

            // Unique per workspace, not database-wide: the number restarts every day in every
            // workspace, and every lookup by number already runs inside one tenant.
            b.HasIndex(x => new { x.TenantId, x.Code }).IsUnique().HasFilter("[IsDeleted] = 0");
            b.HasIndex(x => new { x.BuildingId, x.Status });
            b.HasIndex(x => new { x.TenantId, x.ReporterUserId });
            b.HasIndex(x => x.AssigneeUserId);

            b.HasOne<Building>().WithMany().HasForeignKey(x => x.BuildingId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<IssueGroup>().WithMany().HasForeignKey(x => x.IssueGroupId).OnDelete(DeleteBehavior.Restrict);
            b.HasOne<Apartment>().WithMany().HasForeignKey(x => x.LocationApartmentId).OnDelete(DeleteBehavior.NoAction);
            b.HasOne<Floor>().WithMany().HasForeignKey(x => x.FloorId).OnDelete(DeleteBehavior.NoAction);

            // The four child collections are part of the aggregate and have no life of their own.
            b.HasMany(x => x.Notes).WithOne().HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.Cascade);
            b.HasMany(x => x.Attachments).WithOne().HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.Cascade);
            b.HasMany(x => x.EtaChanges).WithOne().HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.Cascade);
            b.HasMany(x => x.Timeline).WithOne().HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.Cascade);
        });

        builder.Entity<CaseNote>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "CaseNotes", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Content).IsRequired().HasMaxLength(VBuildingConsts.Cases.MaxTextLength);
            b.HasIndex(x => new { x.CaseId, x.IsInternal });
        });

        builder.Entity<CaseAttachment>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "CaseAttachments", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.FileName).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.Property(x => x.ContentType).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.BlobName).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.HasIndex(x => x.CaseId);
        });

        builder.Entity<CaseEtaChange>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "CaseEtaChanges", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Reason).IsRequired().HasMaxLength(VBuildingConsts.Cases.MaxTextLength);
            b.Property(x => x.CurrentSituation).HasMaxLength(VBuildingConsts.Cases.MaxTextLength);
            b.HasIndex(x => x.CaseId);
        });

        builder.Entity<CaseTimelineEntry>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "CaseTimelineEntries", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Detail).HasMaxLength(VBuildingConsts.Cases.MaxTextLength);
            b.HasIndex(x => new { x.CaseId, x.At });
        });

        builder.Entity<UserInvitation>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "UserInvitations", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Email).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Email);
            b.Property(x => x.TokenHash).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.TokenHash);
            b.Property(x => x.RoleNames).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.RoleNames);

            // The token is looked up on every accept-invite request and the row is found by hash
            // alone, without a tenant filter, so this index has to be unique across the database.
            b.HasIndex(x => x.TokenHash).IsUnique().HasFilter("[IsDeleted] = 0");
            b.HasIndex(x => new { x.TenantId, x.Email, x.Status });
        });

        // The three plan tables belong to the host, not to a workspace: they are the catalogue
        // being sold and the record of who bought what. None of them implements IMultiTenant, so
        // ABP adds no tenant filter and no key of theirs may include a tenant column.
        builder.Entity<Plan>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "Plans", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Code).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Code);
            b.Property(x => x.Name).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.Property(x => x.Description).HasMaxLength(VBuildingConsts.MaxLengths.Note);
            b.Property(x => x.MonthlyPrice).HasPrecision(18, 2);

            // One row per tier for the whole installation, so the code is unique globally.
            b.HasIndex(x => x.Code).IsUnique().HasFilter("[IsDeleted] = 0");

            b.HasMany(x => x.Features).WithOne().HasForeignKey(x => x.PlanId)
                .OnDelete(DeleteBehavior.Cascade);

            // Loaded with every plan, always. The feature list *is* the plan: PlanManager.ApplyAsync
            // copies it onto a tenant and explicitly clears whatever the plan does not mention. ABP's
            // repositories do not include navigations unless told to, so without this a plan fetched
            // by id in a fresh DbContext arrives with an empty collection and assigning "pro" would
            // silently wipe the workspace back to the defined defaults instead of upgrading it.
            b.Navigation(x => x.Features).AutoInclude();
        });

        builder.Entity<PlanFeature>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "PlanFeatures", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Name).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Name);
            b.Property(x => x.Value).IsRequired().HasMaxLength(VBuildingConsts.MaxLengths.Code);

            // No soft-delete filter here: PlanFeature is a plain child entity and carries no
            // IsDeleted column, so a filtered index would not compile in SQL Server.
            b.HasIndex(x => new { x.PlanId, x.Name }).IsUnique();
        });

        builder.Entity<TenantPlan>(b =>
        {
            b.ToTable(VBuildingConsts.DbTablePrefix + "TenantPlans", VBuildingConsts.DbSchema);
            b.ConfigureByConvention();
            b.Property(x => x.Note).HasMaxLength(VBuildingConsts.MaxLengths.Note);

            // A workspace is on exactly one plan; PlanManager.AssignAsync updates the row in place
            // rather than inserting a second one, and this index is what keeps that honest.
            b.HasIndex(x => x.TenantId).IsUnique().HasFilter("[IsDeleted] = 0");

            b.HasOne<Plan>().WithMany().HasForeignKey(x => x.PlanId).OnDelete(DeleteBehavior.Restrict);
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
